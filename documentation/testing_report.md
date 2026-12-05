# Validation report

## Automated checks

- Backend deterministic tests: **5 passed** with Python `unittest` (EAR coordinates, >3 second event and single-event behavior, reopen reset, missing-face reset, short-blink counting, invalid EAR input).
- FastAPI import/route smoke check: passed; `/api/health`, `/api/start`, and `/ws` registered. The current pre-existing environment's health will report `degraded` because its MediaPipe 1.2.3 lacks the Face Mesh API; this is surfaced instead of claiming detection is ready.
- Frontend production build: **not run successfully**. `npm run build` reports `vite` is not recognized because frontend dependencies are not installed. `npm ci --offline` could not complete because `wrap-ansi@8.1.0` is absent from the local npm cache; the sandbox command runner also rejected a network install attempt.
- Runtime health HTTP call and live browser/camera/WebSocket test: not completed in this non-interactive environment.

## Environment constraint

The existing backend `.venv` contains MediaPipe 1.2.3, which has no `mp.solutions` API. The project requirement now pins `mediapipe==0.10.14`, whose `solutions.face_mesh` API is used by the implementation. Install the updated requirements into a fresh Python 3.10/3.11 environment before starting the camera stream. Landmark and physical camera behavior have not been verified on this machine.

## Remaining verification

Install frontend/backend dependencies where package registry access is available, then run the README commands, `python -m unittest discover -s tests -v`, `npm run build`, `/api/health`, and a real browser camera session. Camera permissions, Web Audio behavior, and detection under real lighting require an interactive browser and were not claimed as tested here.
