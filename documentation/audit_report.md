# BlinkSense project audit

## Scope and current structure

The existing repository is a nested `drowsy-driver-detection/` project. It contains a React/Vite frontend, one monolithic FastAPI backend, a separate `src/` Python detector, a Flask `website/`, a Jinja `templates/` folder, and many standalone HTML/Python variants at the root. The frontend already has six routed pages and a Tailwind/Recharts UI. A backend virtual environment and frontend `node_modules` are present locally; these are generated dependencies, not source files.

## Findings before changes

- `backend/main.py` starts a second physical camera with OpenCV inside `/ws`; meanwhile `HomePage.jsx` independently opens the browser camera. The browser video is never sent to Python, so the UI feed and detection are from separate cameras.
- The backend uses Haar eye boxes and eye-box height/width as a proxy for EAR. It reports no-eye detections as EAR 0, which can turn an occluded/missing face into a false closed-eye reading. It does not provide facial landmarks or a sound blink metric.
- One module-level detector and camera are shared by all WebSocket clients. There is no connection-safe per-session state, session completion flow, or robust camera/WebSocket lifecycle.
- Frontend `HomePage.jsx` connects on mount (before a user starts detection), has effect dependencies that recreate the socket/camera, and does not send browser camera frames. It requests `Notification` without checking browser support.
- `Analytics.jsx` fabricates random EAR samples and hardcoded blink/PERCLOS/statistics. `Storage.jsx` displays three hardcoded sessions and its clear/download row controls are nonfunctional. `Dashboard.jsx` fetches only once and mixes local alerts with backend state. Settings and alert state persistence are ad hoc.
- Multiple root-level experimental Python/HTML apps duplicate the same product in incompatible architectures. Flask/Jinja and static HTML versions conflict with the requested single FastAPI + React app. They are preserved during this pass pending an explicit archival/removal decision; the supported run path will be documented.
- Existing dependency declarations are loose/inconsistent: MediaPipe is unpinned and backend requirements are duplicated at root. No backend app package, modular detection service, automated backend tests, or project documentation folder existed.
- README claims MediaPipe landmark detection, offline local processing, and features that the implementation does not deliver. CORS is wildcard with credentials.

## Change plan

Preserve the existing React/Vite application and its route/page concepts. Add a modular FastAPI package and a browser-frame WebSocket protocol, deterministic drowsiness state logic, frontend Context-backed localStorage/session state, real-data charts, and backend tests. Keep the old standalone prototypes intact for traceability rather than deleting possibly useful experiments. Validate automated logic/build and API health where local dependencies permit. Physical webcam behavior and alarm playback require an interactive browser/camera and cannot be proven by headless checks.
