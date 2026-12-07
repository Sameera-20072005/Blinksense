import asyncio
import json
import logging
import time
from datetime import datetime, timezone

import cv2
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .detection.drowsiness_detector import DrowsinessTracker
from .detection.face_detection import FaceEyeDetector, mediapipe_compatible

app = FastAPI(title="BlinkSense API", version="2.0.0")
logger = logging.getLogger("blinksense")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["*"])


@app.get("/api/health")
def health():
    compatible = mediapipe_compatible()
    return {"status": "ok" if compatible else "degraded", "detection": "mediapipe-face-mesh",
            "face_mesh_available": compatible, "storage": "none"}


@app.websocket("/ws")
async def detection_stream(socket: WebSocket):
    await socket.accept()
    detector = tracker = None
    start = time.monotonic()
    frames = 0
    ear_sum = 0.0
    try:
        detector = FaceEyeDetector()
        tracker = DrowsinessTracker()
        while True:
            message = await socket.receive()
            if message["type"] == "websocket.disconnect":
                break
            if message.get("text") == "stop":
                await socket.send_json({"type": "stopped"})
                break
            if message.get("text"):
                try:
                    settings = json.loads(message["text"])
                    tracker.threshold = float(settings.get("earThreshold", tracker.threshold))
                    tracker.closure_seconds = float(settings.get("closureDuration", tracker.closure_seconds))
                except (ValueError, TypeError, json.JSONDecodeError):
                    pass
                continue
            data = message.get("bytes")
            if not data:
                continue
            image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            now = time.monotonic()
            timestamp = datetime.now(timezone.utc).isoformat()
            if image is None:
                await socket.send_json({"type": "error", "message": "Invalid image frame"})
                continue
            detected = await asyncio.to_thread(detector.process, image)
            if detected is None:
                tracker.missing_face()
                payload = {"type": "metrics", "face_detected": False, "eye_status": "unavailable",
                           "ear": None, "left_ear": None, "right_ear": None, "landmarks": [],
                           "eyes_closed": False, "closure_duration": 0, "is_drowsy": False,
                           "drowsy_event": False, "total_blinks": tracker.total_blinks, "timestamp": timestamp}
            else:
                state = tracker.update(detected["ear"], now)
                frames += 1
                ear_sum += detected["ear"]
                payload = {"type": "metrics", "face_detected": True, "eye_status": "closed" if state["eyes_closed"] else "open",
                           **detected, **state, "total_blinks": tracker.total_blinks, "timestamp": timestamp,
                           "session_duration": now - start, "avg_ear": ear_sum / frames}
            await socket.send_text(json.dumps(payload))
            await asyncio.sleep(0.05)
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.exception("Detection WebSocket failed")
        try:
            await socket.send_json({"type": "error", "message": str(exc)})
            await socket.close(code=1011, reason="Detection service failed")
        except (RuntimeError, WebSocketDisconnect):
            pass
    finally:
        if detector:
            detector.close()


@app.post("/api/start")
def start_session():
    return {"status": "ready", "timestamp": datetime.now(timezone.utc).isoformat()}
