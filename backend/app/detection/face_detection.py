import cv2
import mediapipe as mp


def mediapipe_compatible():
    return hasattr(mp, "solutions")


class FaceEyeDetector:
    def __init__(self):
        if not mediapipe_compatible():
            raise RuntimeError("This MediaPipe install has no solutions API; install the project requirements (mediapipe==0.10.18)")
        self.mesh = mp.solutions.face_mesh.FaceMesh(max_num_faces=1, refine_landmarks=True,
            min_detection_confidence=0.5, min_tracking_confidence=0.5)

    def process(self, frame):
        from .eye_tracking import eye_ears
        height, width = frame.shape[:2]
        result = self.mesh.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        if not result.multi_face_landmarks:
            return None
        landmarks = result.multi_face_landmarks[0].landmark
        left, right = eye_ears(landmarks)
        overlay = [{"x": round(point.x, 5), "y": round(point.y, 5)} for point in landmarks]
        return {"left_ear": left, "right_ear": right, "ear": (left + right) / 2,
                "landmarks": overlay, "frame_size": {"width": width, "height": height}}

    def close(self):
        self.mesh.close()
