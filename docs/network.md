# Network and Fork Resolution

## Local Multi-node Setup

Run three nodes in separate terminals:

- `npm run dev:node -- --port 3001 --peers http://localhost:3002,http://localhost:3003`
- `npm run dev:node -- --port 3002 --peers http://localhost:3001,http://localhost:3003`
- `npm run dev:node -- --port 3003 --peers http://localhost:3001,http://localhost:3002`

## Node Capabilities

- Broadcast newly mined blocks to peers: `POST /internal/block`
- Request full chain for synchronization: `GET /internal/chain`
- Request missing block range: `GET /internal/blocks?from=n`
- Trigger synchronization and fork resolution: `POST /internal/sync`

## Fork Rule

Nodes apply a heaviest-chain rule (cumulative work by difficulty), with longer-chain tie-breaker.

## Demo Script

Run `npm run simulate:fork` after starting all three nodes. The script intentionally creates competing branches and then triggers sync; nodes converge to the highest-work chain.
