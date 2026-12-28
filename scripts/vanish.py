"""Local video only. The unprocessed input is never used as an error fallback."""
import base64
import json
import queue
import sys
import threading
import time
from contextlib import nullcontext

from pathlib import Path

import cv2
import numpy as np

# Isolated Python (-I) excludes the worker directory.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from vanish_vision import Compositor, Hold, Hotkeys, Vision

WIDTH, HEIGHT, FPS = 1280, 720, 30
BLACK = np.zeros((HEIGHT, WIDTH, 3), np.uint8)


def thumbnail(frame):
    small = cv2.resize(frame, (320, 180), interpolation=cv2.INTER_AREA)
    return base64.b64encode(cv2.imencode('.jpg', small)[1]).decode()


class Effect:
    def __init__(self):
        self.blender = Compositor()
        self.flash = None
        self.state = 'covered'
        self.room = None
        self.deadline = self.changed = 0
        self.preview = None

    def command(self, action, now, mask=None):
        if action == 'capture':
            self.flash = None
            self.changed = 0
            self.state = 'countdown'
            self.deadline = now + 5
            self.room = self.preview = None
        elif action == 'approve' and self.state == 'review':
            self.state = 'hidden'
            self.preview = None
        elif action == 'show' and self.state == 'hidden':
            self.state = 'visible'
            self.changed = now
        elif action == 'hide' and self.state == 'visible':
            self.state = 'hidden'
            self.changed = now
        elif action not in ('status', 'preview'):
            raise ValueError('invalid transition')
        if action in ('hide', 'show'):
            self.flash = self.blender.outline(self.room, mask)

    def render(self, frame, now):
        if frame is None:
            self.flash = None
            self.state = 'lost'
            self.room = self.preview = None
        if self.state == 'countdown' and now >= self.deadline:
            self.room = frame.copy()
            self.preview = thumbnail(self.room)
            self.state = 'review'
        elapsed = now - self.changed
        if elapsed >= .25:
            self.flash = None
        if self.state == 'visible':
            if elapsed >= .25:
                return frame
            start = self.room if self.flash is None else self.flash
            return self.blender.blend(start, frame, max(0, elapsed / .25))
        if self.state == 'hidden':
            if self.flash is not None:
                return self.blender.blend(self.room, self.flash, max(0, 1-elapsed/.25))
            return self.room
        return BLACK


def cameras():
    from cv2_enumerate_cameras import enumerate_cameras
    return {str(c.index): c.name for c in enumerate_cameras(cv2.CAP_DSHOW)
            if 'obs virtual' not in c.name.lower()}


def capture(index, latest, stop):
    camera = cv2.VideoCapture(int(index), cv2.CAP_DSHOW)
    try:
        camera.set(cv2.CAP_PROP_FRAME_WIDTH, WIDTH)
        camera.set(cv2.CAP_PROP_FRAME_HEIGHT, HEIGHT)
        while not stop.is_set():
            ok, image = camera.read()
            if not ok:
                break
            latest[0] = (time.monotonic(), cv2.resize(image, (WIDTH, HEIGHT)))
    finally:
        latest[0] = (0, None)
        camera.release()


def serve(index, synthetic=False, memory=False, gesture=False, outline=False, shortcuts=False):
    import pyvirtualcam
    commands = queue.Queue()
    stop = threading.Event()
    latest = [(0, None)]
    effect = Effect()

    def read():
        for line in sys.stdin:
            commands.put(line.strip())
        stop.set()

    threading.Thread(target=read, daemon=True).start()
    if not synthetic:
        if index not in cameras():
            raise ValueError('camera missing')
        threading.Thread(target=capture, args=(index, latest, stop), daemon=True).start()
        limit = time.monotonic() + 8
        while latest[0][1] is None and time.monotonic() < limit and not stop.wait(.05):
            pass
        if latest[0][1] is None or stop.is_set():
            raise RuntimeError('camera unavailable')

    output = nullcontext() if memory else pyvirtualcam.Camera(
        width=WIDTH, height=HEIGHT, fps=FPS, fmt=pyvirtualcam.PixelFormat.BGR, backend='obs')
    with output as sink:
        keys = Hotkeys(shortcuts)
        vision = Vision(gesture, outline, stop)
        hold = Hold()
        last_sample = last_input = 0
        epoch = 0
        manual = 0
        try:
            while not stop.is_set():
                now = time.monotonic()
                try:
                    action = commands.get_nowait()
                except queue.Empty:
                    action = None
                if action == 'stop':
                    break
                error = False
                current, mask, pose = vision.result
                if now-current > .30:
                    mask = pose = None
                key = keys.poll()
                active = effect.state in ('visible', 'hidden')
                trigger = None
                if active and gesture and current > last_sample:
                    last_sample = current
                    if hold.update(pose, current) and now-manual > 1:
                        trigger = 'hide' if effect.state == 'visible' else 'show'
                if active and key:
                    trigger = key
                if action and action not in ('status', 'preview'):
                    trigger = action
                if trigger:
                    try:
                        if trigger.startswith('show:'):
                            if trigger != f'show:{epoch}':
                                raise ValueError('stale show')
                            trigger = 'show'
                        effect.command(trigger, now, mask)
                        epoch += 1
                        manual = now
                        hold.locked = True
                        hold.release = None
                    except ValueError:
                        error = action not in ('status', 'preview', None)
                stamp, frame = latest[0]
                if synthetic:
                    stamp = now
                    frame = np.full_like(BLACK, (30, 160, 30) if effect.state == 'countdown' else (240, 0, 240))
                elif now - stamp > 1:
                    frame = None
                if frame is not None and effect.state in ('visible', 'hidden') and vision.status == 'ready':
                    # Do not accumulate a hold by counting repeated copies of a stalled camera frame.
                    if stamp > last_input:
                        vision.input = (stamp, frame)
                        last_input = stamp
                else:
                    vision.input = None
                picture = effect.render(frame, now)
                if sink:
                    sink.send(picture)
                if action:
                    preview = effect.preview
                    if action == 'preview' and effect.state in ('visible', 'hidden'):
                        preview = thumbnail(picture)
                    print(json.dumps(dict(state=effect.state, preview=preview, epoch=epoch,
                                          vision=vision.status, gpu=effect.blender.gpu,
                                          shortcuts=len(keys.keys) if shortcuts else None,
                                          remaining=max(0, int(effect.deadline-now+0.99)),
                                          error=error)), flush=True)
                if sink:
                    sink.sleep_until_next_frame()
                else:
                    stop.wait(1/FPS)
        finally:
            stop.set()
            keys.close()
            if sink:
                sink.send(BLACK)


if __name__ == '__main__':
    if sys.argv[1] == '--list':
        print(json.dumps(cameras()))
    else:
        serve(sys.argv[1], '--synthetic' in sys.argv, '--memory' in sys.argv,
              '--gesture' in sys.argv, '--outline' in sys.argv, '--shortcuts' in sys.argv)
