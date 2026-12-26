import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
from vanish import BLACK, Effect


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


if __name__ == '__main__':
    unittest.main()
