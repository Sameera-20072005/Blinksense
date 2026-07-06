from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
import json
import asyncio
from datetime import datetime
import uvicorn
import time

app = FastAPI(title="BlinkSense API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class EyeDetector:
    def __init__(self):
        # Use OpenCV's built-in cascades
        self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        self.eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')
        
        self.session_data = {
            'start_time': None,
            'total_blinks': 0,
            'ear_history': [],
            'current_ear': 0.0,
            'is_drowsy': False,
            'closed_start': None
        }
        
        self.prev_eye_count = 0
        self.blink_counter = 0

    def calculate_ear_simple(self, eye_region):
        if eye_region.size == 0:
            return 0.0
        height, width = eye_region.shape[:2]
        if width == 0:
            return 0.0
        # Normalize to realistic EAR range: open eye ~0.28-0.35, closed ~0.15-0.20
        raw = height / width  # typically 0.3-0.6 for open eyes
        return min(raw * 0.6, 0.4)

    def process_frame(self, frame):
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = self.face_cascade.detectMultiScale(gray, 1.3, 5)
        
        total_ear = 0.0
        eye_count = 0
        
        for (x, y, w, h) in faces:
            # Only search upper 50% of face to avoid nose/mouth false detections
            roi_gray = gray[y:y + h//2, x:x+w]
            eyes = self.eye_cascade.detectMultiScale(roi_gray, 1.1, 3, minSize=(20, 20))
            
            eye_count = len(eyes)
            
            # Calculate EAR for detected eyes
            for (ex, ey, ew, eh) in eyes:
                eye_region = roi_gray[ey:ey+eh, ex:ex+ew]
                ear = self.calculate_ear_simple(eye_region)
                total_ear += ear
            
            # Blink detection
            if self.prev_eye_count >= 2 and eye_count < 2:
                self.blink_counter += 1
                self.session_data['total_blinks'] = self.blink_counter
            
            self.prev_eye_count = eye_count
        
        # Calculate average EAR — if no eyes detected, EAR is 0 (eyes closed)
        avg_ear = total_ear / eye_count if eye_count > 0 else 0.0
        
        self.session_data['current_ear'] = avg_ear
        self.session_data['ear_history'].append({
            'timestamp': datetime.now().isoformat(),
            'ear': avg_ear
        })
        
        # Keep only last 100 readings
        if len(self.session_data['ear_history']) > 100:
            self.session_data['ear_history'].pop(0)
        
        return avg_ear, len(faces) > 0

detector = EyeDetector()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)  # CAP_DSHOW fixes camera issues on Windows
    if not cap.isOpened():
        cap = cv2.VideoCapture(0)
    
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            ear, face_detected = detector.process_frame(frame)
            
            # Check drowsiness (3 seconds threshold)
            current_time = datetime.now()
            is_drowsy = False
            
            # More sensitive drowsiness detection
            if face_detected and ear < 0.22:  # Eyes closed = EAR near 0, open = ~0.25-0.35
                if detector.session_data['closed_start'] is None:
                    detector.session_data['closed_start'] = current_time
                elif (current_time - detector.session_data['closed_start']).total_seconds() >= 3.0:
                    is_drowsy = True
                    print(f"DROWSINESS DETECTED! EAR: {ear:.3f}, Duration: {(current_time - detector.session_data['closed_start']).total_seconds():.1f}s")
            else:
                if detector.session_data['closed_start'] is not None:
                    print(f"Eyes opened, EAR: {ear:.3f}")
                detector.session_data['closed_start'] = None
            
            detector.session_data['is_drowsy'] = is_drowsy
            
            # Send data to frontend
            data = {
                'ear': round(ear, 3),
                'is_drowsy': is_drowsy,
                'face_detected': face_detected,
                'timestamp': current_time.isoformat(),
                'total_blinks': detector.session_data['total_blinks'],
                'eyes_closed_duration': (current_time - detector.session_data['closed_start']).total_seconds() if detector.session_data['closed_start'] else 0
            }
            
            await websocket.send_text(json.dumps(data))
            await asyncio.sleep(0.1)  # 10 FPS
            
    except WebSocketDisconnect:
        pass
    finally:
        cap.release()

@app.post("/api/start")
async def start_session():
    detector.session_data['start_time'] = datetime.now()
    detector.session_data['total_blinks'] = 0
    detector.session_data['ear_history'] = []
    return {"status": "started", "timestamp": detector.session_data['start_time'].isoformat()}

@app.get("/api/metrics")
async def get_metrics():
    return {
        "session_data": detector.session_data,
        "avg_ear": np.mean([h['ear'] for h in detector.session_data['ear_history']]) if detector.session_data['ear_history'] else 0,
        "session_duration": (datetime.now() - detector.session_data['start_time']).total_seconds() if detector.session_data['start_time'] else 0
    }

if __name__ == "__main__":
    import socket
    port = 8000
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(('localhost', port)) == 0:
            port = 8001  # fallback port if 8000 is busy
    print(f"[INFO] Starting server on port {port}")
    uvicorn.run(app, host="0.0.0.0", port=port, reload=False)