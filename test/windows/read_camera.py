"""Read the registered DirectShow device, independently of the producer."""
import time
import sys
import cv2
from cv2_enumerate_cameras import enumerate_cameras

index = next(c.index for c in enumerate_cameras(cv2.CAP_DSHOW) if 'obs virtual' in c.name.lower())
camera = cv2.VideoCapture(index, cv2.CAP_DSHOW)
try:
    assert camera.isOpened()
    deadline = time.monotonic() + 8
    count = 0
    while time.monotonic() < deadline:
        ok, frame = camera.read()
        assert ok
        b, g, r = frame[::8, ::8].mean(axis=(0, 1))
        matches = {'live': min(b,r)>180 and g<50, 'hidden': g>110 and max(b,r)<90,
                   'black': max(b,g,r)<12}[sys.argv[1]]
        if matches:
            count += 1
            if count >= 30:
                break
        else:
            assert not count, (sys.argv[1], count, b,g,r)
    assert count == 30, (sys.argv[1],count,b,g,r)
finally:
    camera.release()
