"""Local landmarks and silhouette. No frames are written to disk."""
import ctypes
import math
import sys
import threading
import time
from contextlib import ExitStack

import cv2
import numpy as np


def forehead_pose(face, hand, aspect):
    # Face Mesh 10 is the forehead, 234 and 454 span the cheeks.
    def distance(a, b):
        return math.hypot((a.x-b.x)*aspect, a.y-b.y)

    width = distance(face[234], face[454])
    if width < .1 or distance(hand[8], hand[12]) > .27*width:
        return False
    if any(distance(hand[i], face[10]) > .43*width for i in (8, 12)):
        return False
    # Both index and middle fingers extended. Reject open palms.
    def extended(tip):
        return distance(hand[tip], hand[0]) > 1.15*distance(hand[tip-2], hand[0])
    return extended(8) and extended(12) and not extended(16) and not extended(20)


class Hold:
    """One event per deliberate hold. Missing tracking never counts as release."""
    def __init__(self):
        self.start = self.release = self.last = None
        self.locked = False

    def update(self, pose, now):
        if self.last is not None and now-self.last > .3:
            self.start = self.release = None
        self.last = now
        if pose is not True:
            self.start = None
            if pose is None:
                self.release = None
            elif self.release is None:
                self.release = now
            elif now-self.release >= .35:
                self.locked = False
            return False
        self.release = None
        if self.locked:
            return False
        if self.start is None:
            self.start = now
        if now-self.start < .4:
            return False
        self.locked = True
        return True


class Models:
    def __init__(self, stack, gesture, outline):
        import mediapipe as mp
        solutions = mp.solutions
        self.segment = stack.enter_context(solutions.selfie_segmentation.SelfieSegmentation(1)) if outline else None
        if gesture:
            self.face = stack.enter_context(solutions.face_mesh.FaceMesh(max_num_faces=2))
            self.hands = stack.enter_context(solutions.hands.Hands(max_num_hands=2, model_complexity=0))
        self.gesture = gesture

    def analyze(self, frame):
        height, width = frame.shape[:2]
        small = cv2.resize(frame, (480, round(480*height/width)))
        rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
        mask = None
        if self.segment:
            confidence = self.segment.process(rgb).segmentation_mask
            mask = (confidence > .65).astype(np.uint8)*255
        pose = None
        if self.gesture:
            faces = self.face.process(rgb).multi_face_landmarks
            hands = self.hands.process(rgb).multi_hand_landmarks
            if faces and len(faces) == 1:
                pose = any(forehead_pose(faces[0].landmark, hand.landmark, width/height)
                           for hand in hands or [])
        return mask, pose


class Vision:
    def __init__(self, gesture, outline, stop):
        self.status = 'loading' if gesture or outline else 'off'
        self.input = None
        self.result = (0, None, None)
        if gesture or outline:
            threading.Thread(target=self.run, args=(gesture, outline, stop), daemon=True).start()

    def run(self, gesture, outline, stop):
        try:
            with ExitStack() as stack:
                models = Models(stack, gesture, outline)
                self.status = 'ready'
                while not stop.wait(.04):
                    pending, self.input = self.input, None
                    if pending is not None:
                        stamp, frame = pending
                        self.result = (stamp, *models.analyze(frame))
        except Exception:
            self.status = 'failed'
            self.result = (0, None, None)


class Compositor:
    def __init__(self):
        self.gpu = False
        try:
            cv2.ocl.setUseOpenCL(True)
            self.gpu = cv2.ocl.useOpenCL() and bool(cv2.ocl.Device_getDefault().type() & cv2.ocl.Device_TYPE_GPU)
        except (cv2.error, AttributeError):
            pass

    def blend(self, base, overlay, opacity):
        if self.gpu:
            try:
                return cv2.addWeighted(cv2.UMat(base), 1-opacity, cv2.UMat(overlay), opacity, 0).get()
            except cv2.error:
                self.gpu = False
        return cv2.addWeighted(base, 1-opacity, overlay, opacity, 0)

    def outline(self, room, mask):
        if mask is None or not mask.any():
            return None
        # Render only a synthetic contour from a pre-transition mask.
        edge = cv2.morphologyEx(mask, cv2.MORPH_GRADIENT, np.ones((5, 5), np.uint8))
        glow = cv2.GaussianBlur(edge, (17, 17), 4)
        light = cv2.addWeighted(edge, .78, glow, .9, 0)
        light = cv2.resize(light, (room.shape[1], room.shape[0]))
        return cv2.add(room, cv2.merge([light, light, light//2]))


class Hotkeys:
    # Thread-local Win32 message queue, no keyboard hook or key logging.
    def __init__(self, enabled):
        self.keys = {}
        if enabled and sys.platform == 'win32':
            api = ctypes.windll.user32
            for key, action in [(ord('H'), 'hide'), (ord('J'), 'show')]:
                if api.RegisterHotKey(None, key, 0x4003, key):  # Ctrl+Alt, no repeat
                    self.keys[key] = action

    def poll(self):
        if self.keys:
            from ctypes.wintypes import MSG
            message = MSG()
            if ctypes.windll.user32.PeekMessageW(ctypes.byref(message), None, 0x312, 0x312, 1):
                return self.keys.get(message.wParam)
        return None

    def close(self):
        for key in self.keys:
            ctypes.windll.user32.UnregisterHotKey(None, key)
        self.keys.clear()
