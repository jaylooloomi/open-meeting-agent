"""Capture lane selection contracts, without opening physical devices."""
import unittest
from windows_audio import capture_lanes


class LaneTests(unittest.TestCase):
    def test_participant_retains_both_selected_endpoints(self):
        self.assertEqual(capture_lanes(1, 2), [('mic', 1), ('system', 2)])

    def test_listener_does_not_require_or_open_an_input(self):
        self.assertEqual(capture_lanes(None, 2, True), [('system', 2)])


if __name__ == '__main__':
    unittest.main()
