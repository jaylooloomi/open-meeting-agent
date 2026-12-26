"""Local video only. The unprocessed input is never used as an error fallback."""
import base64
import json
import queue
import sys
import threading
import time
from contextlib import nullcontext

import cv2
import numpy as np

WIDTH, HEIGHT, FPS = 1280, 720, 30
BLACK = np.zeros((HEIGHT, WIDTH, 3), np.uint8)


class Effect:
    def __init__(self):
        self.state = 'covered'
        self.room = None
        self.deadline = self.changed = 0
        self.preview = None

    def command(self, action, now):
        if action == 'capture':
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
        elif action != 'status':
            raise ValueError('invalid transition')

    def render(self, frame, now):
        if frame is None:
            self.state = 'lost'
            self.room = self.preview = None
        if self.state == 'countdown' and now >= self.deadline:
            self.room = frame.copy()
            small = cv2.resize(frame, (320, 180), interpolation=cv2.INTER_AREA)
            self.preview = base64.b64encode(cv2.imencode('.jpg', small)[1]).decode()
            self.state = 'review'
        elapsed = now - self.changed
        if self.state == 'visible':
            alpha = min(1.0, elapsed / 0.25)
            return cv2.addWeighted(self.room, 1-alpha, frame, alpha, 0)
        if self.state == 'hidden':
            # Glow uses the approved room alone, including the very first hidden frame.
            if self.changed and elapsed < 0.25:
                return cv2.addWeighted(self.room, 1, BLACK, 0, 36 * (1-elapsed/0.25))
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


def serve(index, synthetic=False, memory=False):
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
                if action:
                    try:
                        effect.command(action, now)
                    except ValueError:
                        error = True
                stamp, frame = latest[0]
                if synthetic:
                    frame = np.full_like(BLACK, (30, 160, 30) if effect.state == 'countdown' else (240, 0, 240))
                elif now - stamp > 1:
                    frame = None
                picture = effect.render(frame, now)
                if sink:
                    sink.send(picture)
                if action:
                    print(json.dumps(dict(state=effect.state, preview=effect.preview,
                                          remaining=max(0, int(effect.deadline-now+0.99)),
                                          error=error)), flush=True)
                if sink:
                    sink.sleep_until_next_frame()
                else:
                    stop.wait(1/FPS)
        finally:
            stop.set()
            if sink:
                sink.send(BLACK)


if __name__ == '__main__':
    if sys.argv[1] == '--list':
        print(json.dumps(cameras()))
    else:
        serve(sys.argv[1], '--synthetic' in sys.argv, '--memory' in sys.argv)
