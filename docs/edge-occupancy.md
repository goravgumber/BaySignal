# Edge Occupancy Pipeline

BaySignal processes parking occupancy at the facility edge (`raspberry_pi/`) instead of streaming raw camera video to the cloud.

## Why Edge Processing

- **Bandwidth efficiency**: Only compact JSON bay-state deltas (`slot_code`, `occupied`, `confidence`, `timestamp`) leave the facility.
- **Low latency**: Slot classification runs locally on the edge node (Raspberry Pi / Linux edge host).
- **Cryptographic device trust**: Every observation is signed with an Ed25519 private key (`device_signing.py`) and verified by the backend before updating bay state.

## ROI Bay Classification

1. Each parking bay is mapped to a Region of Interest (`SLOT_ZONES` in `edge_occupancy_agent.py`).
2. When OpenCV (`cv2`) is available, frames are cropped per ROI and evaluated for occupancy. When running without camera hardware, deterministic simulation mode generates realistic bay transitions for end-to-end testing.
3. Payloads are published either to the signed HTTP endpoint (`/api/devices/:deviceId/observations` or `/api/simulation/pi-payload`) or over MQTT (`baysignal/<facility>/occupancy`).
