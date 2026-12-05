class DrowsinessTracker:
    """Per-connection tracker. Missing observations pause/reset evidence safely."""
    def __init__(self, threshold=0.25, closure_seconds=3.0):
        self.threshold = threshold
        self.closure_seconds = closure_seconds
        self.closed_since = None
        self.alerted = False
        self.total_blinks = 0
        self.was_closed = False
        self.last_closed_at = None
        self.blink_durations = []

    def update(self, ear, timestamp):
        closed = ear < self.threshold
        if closed:
            if self.closed_since is None:
                self.closed_since = timestamp
            self.was_closed = True
            duration = max(0.0, timestamp - self.closed_since)
            event = duration > self.closure_seconds and not self.alerted
            if event:
                self.alerted = True
            return {"eyes_closed": True, "closure_duration": duration, "is_drowsy": self.alerted, "drowsy_event": event}
        if self.was_closed:
            blink_duration = max(0.0, timestamp - self.closed_since) if self.closed_since is not None else 0
            if blink_duration <= 1.0:
                self.total_blinks += 1
                self.blink_durations.append(blink_duration)
            self.was_closed = False
        self.closed_since = None
        self.alerted = False
        return {"eyes_closed": False, "closure_duration": 0.0, "is_drowsy": False, "drowsy_event": False}

    def missing_face(self):
        self.closed_since = None
        self.alerted = False
        self.was_closed = False
