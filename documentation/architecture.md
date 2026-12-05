# BlinkSense architecture

The React application requests camera permission and captures one JPEG frame about every 100 ms. Frames travel over one WebSocket connection to FastAPI. The backend decodes frames with OpenCV and runs MediaPipe Face Mesh, extracts six contour points from each eye, computes left/right EAR, and updates a per-connection closure/blink tracker. It returns JSON metrics and normalized landmarks. No Python camera device is opened, no database is configured, and alerts are not persisted by the service.

The React Context owns temporary metrics and a bounded live chart history in memory. It persists settings, alerts, and completed session summaries to browser localStorage. The UI creates a browser alert when it receives the one-shot `drowsy_event` metric, then updates all pages from that shared state. Eye reopening or face loss clears the backend closure evidence; face loss reports `unavailable` and never counts as closed.

## WebSocket messages

Client sends one JSON settings object (`earThreshold`, `closureDuration`) and then binary JPEG frames. Client may send text `stop`. Server sends `type: metrics` messages containing `face_detected`, bilateral and average EAR (or `null` if unavailable), eye state, normalized face landmarks, closure duration, blink count, timestamp, and a one-shot `drowsy_event` flag. Server does not keep session state after disconnect.

## Data lifecycle

| Data | Location | Lifetime |
| --- | --- | --- |
| Camera frames and detector tracker | Browser/backend memory | Current WebSocket only |
| Live chart samples | React memory | Current page session |
| Alerts/settings/session summaries | Browser localStorage | Until user clears browser data |

There are no SQL/NoSQL dependencies, database tables, alert persistence endpoints, or backend alert storage.
