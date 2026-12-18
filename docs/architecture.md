# Architecture

BaySignal separates edge-level occupancy perception from cloud state management and real-time operator visibility.

## Repository Layout

```text
BaySignal/
├── client/                  # React + Vite + Tailwind spatial bay control UI
├── server/                  # Express + Prisma + PostgreSQL + Socket.IO API
├── raspberry_pi/            # Edge occupancy agent (ROI detection, MQTT, Ed25519 signing)
├── docs/                    # Architecture, edge pipeline, API docs, and screenshots
├── CONTRIBUTING.md
└── README.md
```

## End-to-End Data Flow

| Stage | Component | Responsibility |
| :--- | :--- | :--- |
| 1. Edge Perception | `raspberry_pi/edge_occupancy_agent.py` | Evaluates predefined bay ROI zones (`SLOT_ZONES`) via OpenCV/YOLO or simulated telemetry and computes occupancy + confidence |
| 2. Authenticated Transport | `raspberry_pi/device_signing.py` | Signs observation payloads with Ed25519 device keys before sending over HTTPS or MQTT |
| 3. Cloud Ingestion & State | `server/` (Express + Prisma) | Verifies device signatures, stores bay observations in PostgreSQL, and runs atomic reservation transactions |
| 4. Real-Time Broadcast | Socket.IO Gateway | Pushes bay status updates, device health, and alerts to connected clients |
| 5. Operator Console | `client/` (React) | Renders the live spatial bay map, occupancy metrics, reservations, and simulator controls |
