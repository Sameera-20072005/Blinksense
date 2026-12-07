import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from app.main import app

from app.detection.eye_tracking import calculate_ear
from app.detection.drowsiness_detector import DrowsinessTracker


class DetectionTests(unittest.TestCase):
 def test_websocket_client_disconnect_is_graceful(self):
    with TestClient(app) as client:
        with client.websocket_connect("/ws"):
            pass

 def test_known_ear(self):
    points = [(0, 0), (1, 1), (2, 1), (4, 0), (2, -1), (1, -1)]
    self.assertAlmostEqual(calculate_ear(points), 0.5)


 def test_closed_duration_emits_one_event_and_reopens(self):
    tracker = DrowsinessTracker(threshold=.25, closure_seconds=3)
    self.assertFalse(tracker.update(.1, 0)["drowsy_event"])
    self.assertFalse(tracker.update(.1, 2)["drowsy_event"])
    self.assertFalse(tracker.update(.1, 3)["drowsy_event"])
    self.assertTrue(tracker.update(.1, 3.2)["drowsy_event"])
    self.assertFalse(tracker.update(.1, 4)["drowsy_event"])
    self.assertFalse(tracker.update(.3, 4.1)["is_drowsy"])
    self.assertFalse(tracker.update(.1, 5)["drowsy_event"])
    self.assertTrue(tracker.update(.1, 8.1)["drowsy_event"])


 def test_missing_face_resets_closure_without_event(self):
    tracker = DrowsinessTracker()
    tracker.update(.1, 0)
    tracker.missing_face()
    self.assertFalse(tracker.update(.1, 3.5)["drowsy_event"])

 def test_short_closure_counts_as_blink(self):
    tracker = DrowsinessTracker()
    tracker.update(.1, 1.0)
    state = tracker.update(.3, 1.2)
    self.assertFalse(state["eyes_closed"])
    self.assertEqual(tracker.total_blinks, 1)


 def test_invalid_ear_shape(self):
    with self.assertRaises(ValueError):
        calculate_ear([(0, 0)])


if __name__ == "__main__":
    unittest.main()
