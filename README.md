# UAV Audit Chain (Bloomington Drone Flight Log)

Graduate project implementation built from the `anders94/blockchain-demo` visual baseline.

This app ingests Bloomington UAV flight logs, canonicalizes them into deterministic transactions,
signs transactions with issuer keys, mines PoW blocks, computes Merkle roots/proofs, validates chain integrity,
and exposes API/UI tooling for exploration and verification.

## Features

- Deterministic ingestion pipeline with raw snapshot caching
- Canonical transaction mapping and hashing (`txHash = SHA-256(canonicalTxJson)`)
- ECDSA signing (`secp256k1`) for authenticity checks
- PoW mining with configurable difficulty
- Merkle root generation, proof generation, and proof verification
- Full-chain validation: links, PoW, merkle root, signatures
- Multi-node local simulation with fork resolution by cumulative work
- REST API and UI pages for dataset exploration, block exploration, and proof verification

## Install

```bash
npm install
```

## Data Ingestion

Supports CSV/JSON/XML formats (at least two required; all three are implemented):

```bash
npm run ingest:csv
npm run ingest:json
npm run ingest:xml
```

Outputs:

- raw snapshots: `data/raw/`
- processed canonical tx files: `data/processed/transactions_*.json`
- latest canonical tx snapshot: `data/processed/transactions_latest.json`

## Build Signed Chain

```bash
npm run build:chain
```

Output ledger:

- `data/chain/ledger.json`

## Run Web App

```bash
npm start
```

Open:

- `http://localhost:3000/`
- `http://localhost:3000/dataset`
- `http://localhost:3000/blocks`
- `http://localhost:3000/verify`

## Run Tests

```bash
npm test
```

## API Endpoints

- `GET /api/chain`
- `GET /api/block/:hash`
- `GET /api/tx/:txHash`
- `GET /api/proof/:txHash`
- `POST /api/verify`
- `GET /api/flights?location=&model=&startDate=&endDate=`

## Run 3 Local Nodes + Fork Demo

Terminal 1:

```bash
npm run dev:node -- --port 3001 --peers http://localhost:3002,http://localhost:3003
```

Terminal 2:

```bash
npm run dev:node -- --port 3002 --peers http://localhost:3001,http://localhost:3003
```

Terminal 3:

```bash
npm run dev:node -- --port 3003 --peers http://localhost:3001,http://localhost:3002
```

Fork simulation:

```bash
npm run simulate:fork
```

## Project Docs

- `docs/data_dictionary.md`
- `docs/key_management.md`
- `docs/network.md`
- `docs/implementation_report_ieee.md`
- `docs/overleaf/main.tex` (IEEEtran Overleaf version)
