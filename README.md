# BlinkSense – Driver Drowsiness Detection

BlinkSense is a local React/Vite interface with a Python FastAPI service. The browser owns camera permission, captures webcam frames, and sends JPEG frames over a WebSocket to the backend. MediaPipe Face Mesh estimates left/right eye landmarks and EAR. The browser stores alert history, settings, and completed session summaries in localStorage. The Python service keeps metrics in memory for one WebSocket session; it has no database and no alert persistence API.

## Features

- Live camera preview, bilateral EAR, eye state, closure duration, blink count, and face availability.
- A drowsiness event after continuous low EAR for longer than the configured duration (3 seconds by default); one event per closure, reset on reopen or missing face.
- Browser visual/audio alert, local alert history, acknowledgement, and clearing.
- Dashboard and analytics from received metrics, local alerts, and saved sessions. Live metric history is intentionally temporary in memory.
- Local session summaries and JSON/CSV export.
- Locally saved EAR/closure/audio/visual settings.

## Layout

- `backend/app/`: FastAPI entry point and modular MediaPipe/EAR/state-tracking code.
- `backend/tests/`: deterministic EAR and closure-state tests.
- `frontend/src/context/`: shared React state and browser persistence.
- `frontend/src/pages/`: monitor, dashboard, analytics, storage, alerts, and settings.
- `documentation/`: audit and validation reports.
- `legacy/prototypes/html/`: standalone HTML prototypes from earlier iterations.
- `legacy/prototypes/python/`: older Flask, Streamlit, and OpenCV experiments.
- `legacy/manual_tests/`: one-off camera and dependency checks.
- `legacy/launchers/`: batch/Python launchers retained for the older experiments.
- `src/`, `website/`, `static_website/`, and `templates/`: earlier detector and web experiments kept separate from the supported React/FastAPI run path.

## Windows PowerShell setup

Backend (Python 3.10 or 3.11 is recommended for MediaPipe 0.10.18):

```powershell
cd .\backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend, in another PowerShell window:

```powershell
cd .\frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (default `http://localhost:3000`). Allow camera access when prompted. The application must be served from localhost or HTTPS for browser camera access. Stop detection before closing the page to save its session summary.

## API

- `GET http://127.0.0.1:8000/api/health` returns backend status and confirms no server storage.
- `POST http://127.0.0.1:8000/api/start` returns a ready timestamp.
- `WS ws://127.0.0.1:8000/ws` accepts JSON settings followed by binary JPEG frames; sends JSON metric messages. Send text `stop` to end the stream.
- Interactive API docs: `http://127.0.0.1:8000/docs`.

No database, server-side alert store, or alert API is used. Browser records are in localStorage under `blinksense-alerts`, `blinksense-settings`, and `blinksense-sessions`.

## Tests and troubleshooting

Run deterministic backend checks from `backend` with `python -m unittest discover -s tests -v`. Install declared dependencies first. `npm run build` validates the frontend production bundle.

- Camera unavailable: use localhost/HTTPS, grant browser camera permission, and close other apps holding the camera.
- Backend connection error: verify port 8000 and `/api/health`; set `VITE_API_URL` if using a different host.
- MediaPipe API error: use the pinned `mediapipe==0.10.18`; newer 1.x package releases do not expose the legacy `solutions.face_mesh` API used here.
- Audio silent: browsers may require user interaction before Web Audio playback; press Start detection and verify system volume.
- Empty analytics: analytics samples are in-memory and start accumulating only while detection is running.

Detection is an assistive prototype, not a substitute for rest or safe driving decisions. The EAR threshold should be tuned for the camera, lighting, and user; no labeled dataset accuracy claim is made.

#Commands
Step 1: Create a new environment
py -3.11 -m venv .venv_clean

Step 2: Activate it
.\.venv_clean\Scripts\activate

Step 3: Upgrade pip
python -m pip install --upgrade pip

Step:4 Install dependencies
python -m pip install --no-cache-dir -r requirements.txt

Let the installation finish completely.

Do not run separate pip install --upgrade numpy or pip install --force-reinstall matplotlib commands afterward.
4. Verify all packages
Run this command:
python -c "import numpy, cv2, matplotlib, mediapipe, fastapi, pydantic; print('NumPy:', numpy.__version__); print('OpenCV:', cv2.__version__); print('Matplotlib:', matplotlib.__version__); print('MediaPipe:', mediapipe.__version__); print('FastAPI:', fastapi.__version__); print('Pydantic:', pydantic.__version__)"


Then:
python -m pip check


5. Test your backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
