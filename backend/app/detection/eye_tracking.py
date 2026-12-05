from math import hypot

# MediaPipe Face Mesh eye contour points (six-point EAR ordering).
LEFT_EYE = (362, 385, 387, 263, 373, 380)
RIGHT_EYE = (33, 160, 158, 133, 153, 144)


def calculate_ear(points):
    """Calculate EAR from six 2D points ordered around an eye."""
    if len(points) != 6:
        raise ValueError("EAR requires exactly six landmark points")
    p1, p2, p3, p4, p5, p6 = points
    horizontal = hypot(p1[0] - p4[0], p1[1] - p4[1])
    if horizontal == 0:
        return 0.0
    return (hypot(p2[0] - p6[0], p2[1] - p6[1]) + hypot(p3[0] - p5[0], p3[1] - p5[1])) / (2 * horizontal)


def eye_ears(landmarks):
    xy = [(point.x, point.y) for point in landmarks]
    return calculate_ear([xy[i] for i in LEFT_EYE]), calculate_ear([xy[i] for i in RIGHT_EYE])
