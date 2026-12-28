import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
from vanish import BLACK, Effect
from vanish_vision import Compositor, Hold, Hotkeys, Models, forehead_pose


class Privacy(unittest.TestCase):
    def setUp(self):
        self.fx = Effect()
        self.live = np.full_like(BLACK, (255, 0, 255))
        self.room = np.full_like(BLACK, (0, 120, 0))

    def ready(self):
        self.fx.command('capture', 1)
        self.assertFalse(self.fx.render(self.live, 5.99).any())
        self.assertFalse(self.fx.render(self.room, 6).any())
        self.assertEqual(self.fx.state, 'review')
        self.assertTrue(self.fx.preview)
        self.fx.command('approve', 7)

    def test_never_show_before_review(self):
        for action in ['show', 'approve', 'hide']:
            with self.assertRaises(ValueError):
                self.fx.command(action, 0)
        self.assertFalse(self.fx.render(self.live, 0).any())
        self.ready()
        self.room[:] = 255
        self.assertEqual(int(self.fx.render(self.live, 7).max()), 120)

    def test_100_cycles_no_live_pixels_even_during_glow(self):
        self.ready()
        for i in range(100):
            t = 10 + i
            self.fx.command('show', t)
            self.assertTrue(np.array_equal(self.fx.render(self.live, t+.3), self.live))
            self.fx.command('hide', t+.4)
            for offset in [.4, .5, .8]:
                hidden = self.fx.render(self.live, t+offset)
                self.assertTrue(np.array_equal(hidden, self.fx.render(BLACK, t+offset)))
                self.assertLess(int(hidden[:, :, 0].max()), 50)

    def test_retake_and_loss_require_fresh_review(self):
        self.ready()
        self.fx.command('show', 8)
        self.fx.command('capture', 9)
        self.assertFalse(self.fx.render(self.live, 10).any())
        self.assertFalse(self.fx.render(None, 15).any())
        self.assertFalse(self.fx.render(self.live, 16).any())
        self.assertIsNone(self.fx.room)
        with self.assertRaises(ValueError):
            self.fx.command('show', 17)


class VisionTests(unittest.TestCase):
    def test_two_fingers_only(self):
        from types import SimpleNamespace
        def pt(x,y):
            return SimpleNamespace(x=x, y=y)
        face = [pt(.5,.5)]*468
        face[10], face[234], face[454] = pt(.5,.2), pt(.35,.5), pt(.65,.5)
        hand = [pt(.45,.43)]*21
        hand[0], hand[8], hand[12] = pt(.4,.60), pt(.48,.21), pt(.51,.22)
        self.assertTrue(forehead_pose(face, hand, 16/9))
        hand[16] = pt(.53,.21)
        self.assertFalse(forehead_pose(face, hand, 16/9))
        hand[16], hand[12] = pt(.45,.43), pt(.75,.21)
        self.assertFalse(forehead_pose(face, hand, 16/9))

    def test_hold_requires_release_and_fresh_samples(self):
        h = Hold()
        for t in [0, .1, .2, .9, 1.1]:
            self.assertFalse(h.update(True,t))
        self.assertTrue(h.update(True,1.31))
        for i in range(15):
            self.assertFalse(h.update(None if i < 7 else True, 1.4+i*.1))
        for i in range(6):
            h.update(False, 3+i*.1)
        self.assertEqual(sum(h.update(True,4+i*.1) for i in range(15)),1)

    def test_models_on_public_domain_nasa_fixture(self):
        from contextlib import ExitStack
        from importlib.util import find_spec
        import cv2
        source = Path(find_spec('skimage').origin).parent / 'data' / 'astronaut.png'
        image = cv2.imdecode(np.fromfile(source, dtype=np.uint8), cv2.IMREAD_COLOR)
        with ExitStack() as stack:
            mask, gesture = Models(stack, True, True).analyze(image)
        self.assertIs(gesture, False)
        self.assertGreater(mask.mean(), 12)
        self.assertLess(mask.mean(), 245)

    def test_outline_is_frozen_and_contains_no_live_texture(self):
        effect = Effect()
        effect.state = 'visible'
        effect.room = BLACK.copy()
        mask = np.zeros((180,320),np.uint8)
        mask[40:140,90:230] = 255
        effect.command('hide',10,mask)
        marker = np.full_like(BLACK, 255)
        first = effect.render(marker,10)
        self.assertTrue(first.any())
        self.assertTrue(np.array_equal(first, effect.render(BLACK,10)))
        self.assertFalse(effect.render(marker,10.3).any())

    def test_gpu_error_falls_back_to_cpu(self):
        from unittest.mock import patch
        import cv2
        mixer = Compositor()
        mixer.gpu = True
        with patch.object(cv2,'UMat',side_effect=cv2.error('no device')):
            self.assertTrue(np.array_equal(mixer.blend(BLACK,BLACK,.5),BLACK))
        self.assertFalse(mixer.gpu)

    @unittest.skipUnless(sys.platform == 'win32', 'Win32 only')
    def test_windows_hotkey_registration_dispatch_and_cleanup(self):
        import ctypes
        keys = Hotkeys(True)
        try:
            self.assertEqual(len(keys.keys),2)
            for key, action in [('H','hide'),('J','show')]:
                thread = ctypes.windll.kernel32.GetCurrentThreadId()
                self.assertTrue(ctypes.windll.user32.PostThreadMessageW(thread,0x312,ord(key),0))
                self.assertEqual(keys.poll(),action)
        finally:
            keys.close()
        self.assertFalse(keys.keys)


if __name__ == '__main__':
    unittest.main()
