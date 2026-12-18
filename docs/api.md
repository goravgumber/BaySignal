# API Reference

Base URL: `http://localhost:4000/api`

## Core Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Service and database health check |
| `POST` | `/auth/login` | Authenticate operator or driver (`DRIVER`, `OWNER`, `ADMIN`) |
| `GET` | `/slots` | List parking bays with zone metadata and current occupancy state |
| `POST` | `/reservations` | Create an atomic bay reservation (`slotId`, `vehicleNumber`, `durationHours`) |
| `GET` | `/reservations` | List active and historical reservations |
| `POST` | `/devices/:deviceId/observations` | Ingest Ed25519-signed edge occupancy payloads |
| `POST` | `/simulation/pi-payload` | Ingest simulated edge observations for local testing |
| `GET` | `/alerts` | List facility alerts and device health warnings |
