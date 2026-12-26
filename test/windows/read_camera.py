"""Read the registered DirectShow device, independently of the producer."""
import time
import sys
import threading
from pathlib import Path
import cv2
from cv2_enumerate_cameras import enumerate_cameras

index = next(c.index for c in enumerate_cameras(cv2.CAP_DSHOW) if 'obs virtual' in c.name.lower())
# Exercise the production camera reader with the registered DirectShow device.
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
from vanish import capture

latest = [(0, None)]
stop = threading.Event()
thread = threading.Thread(target=capture, args=(index, latest, stop), daemon=True)
thread.start()
try:
    previous = 0
    deadline = time.monotonic() + 8
    count = 0
    b = g = r = None
    while time.monotonic() < deadline:
        stamp, frame = latest[0]
        if stamp <= previous or frame is None:
            time.sleep(.002)
            continue
        previous = stamp
        assert frame.shape == (720, 1280, 3)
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
    stop.set()
    thread.join(2)
    assert not thread.is_alive()
