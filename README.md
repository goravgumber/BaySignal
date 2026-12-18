# BaySignal

An open-source **Edge Computing Smart Parking** platform built with **React**, **Express**, **PostgreSQL (Prisma)**, **Socket.IO**, and a **Python Raspberry Pi Edge Agent**. BaySignal processes bay occupancy at the facility edge, signs observations with Ed25519 device keys, and streams live availability to an operator control room.

> **Project Scope:** BaySignal is a personal open-source engineering project focused on edge-computed parking occupancy, cryptographic device authentication, and transactional bay reservations. Hardware gate/ANPR integration is simulated when physical camera hardware is not attached.

![BaySignal Operator Portal](docs/screenshots/operator-portal.png)

## Live Demo & Test Accounts

Try the hosted sandbox at **[smartpark-client.onrender.com](https://smartpark-client.onrender.com)** using any of the role-based demo accounts below (shared sandbox password: `BaySignalOps@2026!`):

| Role | Email | Access Scope |
| :--- | :--- | :--- |
| Platform Admin | `gorav@baysignal.dev` | Full facility control, Edge Nodes, Analytics, Revenue, CO2 Impact, ROI & Audit |
| Facility Manager | `manager@baysignal.dev` | Bay Control, Reservations, Alerts, Analytics, Revenue, CO2 Impact |
| Device Technician | `tech@baysignal.dev` | Edge Nodes & Camera Health, Alerts, Bay Control |
| Gate Attendant | `attendant@baysignal.dev` | Bay Control, Reservations check-in / check-out, Alerts |
| Commuter Driver | `driver@baysignal.dev` | Self-service Reservations & Digital Gate Pass |

> Note: Render free-tier services sleep after inactivity; the first request may take ~30–45 seconds to wake up.

## Edge-to-Cloud Architecture

Instead of streaming raw camera video to the cloud, BaySignal evaluates predefined bay Regions of Interest (`SLOT_ZONES`) at the facility edge and publishes compact, signed state deltas:

| Stage | Layer | Component | Responsibility |
| :--- | :--- | :--- | :--- |
| 1. Perception | Edge (`raspberry_pi/`) | `edge_occupancy_agent.py` | Evaluates bay ROI zones via OpenCV or simulated frames and computes occupancy state |
| 2. Signing | Edge (`raspberry_pi/`) | `device_signing.py` | Signs observation payloads with Ed25519 device private keys |
| 3. Ingestion | Cloud (`server/`) | Express + Prisma + PostgreSQL | Verifies device signatures, persists bay states, and handles atomic reservation locks |
| 4. Broadcast | Cloud (`server/`) | Socket.IO Gateway | Pushes `slot:updated`, device health, and alert events in real time |
| 5. Control Room | Client (`client/`) | React + Vite + Tailwind | Renders the spatial drive-lane bay map, occupancy telemetry, and reservation drawer |

## Folder Structure

```text
BaySignal/
├── client/                  # React + Vite + Tailwind spatial bay control UI
│   └── src/
│       ├── components/      # AppShell, Sidebar, Header, SimulationPanel
│       ├── hooks/           # Socket.IO realtime subscription hooks
│       ├── pages/           # MapOverviewPage, ReservationsPage, AlertsPage, AdminPage
│       └── store/           # Auth and RBAC session state
├── server/                  # Express + Prisma + PostgreSQL + Socket.IO API
│   ├── prisma/              # Database schema and migrations
│   └── src/                 # Routes, RBAC middleware, device verification, simulation
├── raspberry_pi/            # Edge occupancy agent and Ed25519 signing
│   ├── edge_occupancy_agent.py
│   ├── device_signing.py
│   └── test_device_signing.py
├── docs/                    # Architecture, edge pipeline, API docs, and screenshots
├── CONTRIBUTING.md
└── LICENSE
```

## Quick Start

<details>
<summary><strong>Run Backend, Frontend, and Edge Agent Locally</strong></summary>

1. **Backend (`server/`):**
   ```bash
   cd server
   npm install
   cp .env.example .env
   npx prisma migrate deploy
   npm run dev
   ```

2. **Frontend (`client/`):**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. **Edge Agent (`raspberry_pi/`):**
   ```bash
   cd raspberry_pi
   pip install -r requirements.txt
   python edge_occupancy_agent.py
   ```

</details>

## Documentation

- [System Architecture](docs/architecture.md)
- [Edge Occupancy Pipeline](docs/edge-occupancy.md)
- [API Reference](docs/api.md)
- [Contributing Guide](CONTRIBUTING.md)

## Author

Built and maintained by **Gorav Gumber** — [GitHub](https://github.com/goravgumber) · [LinkedIn](https://www.linkedin.com/in/gorav-gumber-9319a2342/)

## License

MIT — see [LICENSE](LICENSE).
