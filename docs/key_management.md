# Key Management

## Roles

- `CityIssuer`: signs official ingested UAV transactions.
- `Auditor`: signs node-local audit/fork simulation events.

## Key Generation

Run `npm run build:chain` (or any script that loads keys) to auto-create keys in `keys/`:

- `keys/cityissuer.private.pem`
- `keys/cityissuer.public.pem`
- `keys/auditor.private.pem`
- `keys/auditor.public.pem`

## Signature Model

- `signature = Sign(issuerPrivateKey, txHash)` using ECDSA `secp256k1`.
- Verification checks:
  - recomputed `SHA-256(canonicalTxJson)` equals `txHash`
  - canonical JSON re-serialization is stable
  - ECDSA signature validates against `issuerPublicKey`

Unsigned or invalidly signed transactions are rejected during `validateChain()`.
