# Contributing to BaySignal

Contributions are welcome. This repository follows a structured branching workflow so `main` stays deployable.

## Branching Workflow

- `main`: Production-ready code. Do not commit directly to `main`.
- `develop`: Integration branch for verified features. Branch new work from `develop`.
- `feat/<name>`, `fix/<name>`, `docs/<name>`: Feature branches merged back into `develop` after checks pass.

## Local Checks

Before opening a pull request or merging into `develop`:

```bash
# Backend tests
cd server && npm test

# Frontend build
cd client && npm run build

# Edge signing unit tests
cd raspberry_pi && python -m unittest test_device_signing.py
```
