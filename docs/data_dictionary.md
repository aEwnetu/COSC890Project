# Data Dictionary and Canonicalization

## Canonical Transaction Fields

Each ingested UAV record is normalized to a canonical JSON transaction with these fields:

- `flight_id`
- `timestamp`
- `department`
- `drone_make_model`
- `faa_drone_reg`
- `pilot_certificate`
- `location_area_surveyed`
- `street_address_area_surveyed`
- `authorized_use`
- `source_url`
- `snapshot_hash`
- `canonicalTxJson`
- `txHash`

## Canonicalization Rules

- Keys are serialized in lexicographic order at all object levels.
- Strings are trimmed and internal whitespace is collapsed to single spaces.
- Timestamps are normalized to UTC ISO-8601 when parseable.
- `null` and `undefined` are normalized to empty strings.
- `txHash = SHA-256(canonicalTxJson)`.

## Reproducibility

- Raw snapshots are cached in `data/raw/` with timestamped filenames.
- Processed canonical transactions are stored in `data/processed/`.
- If the same source snapshot is used, canonical transactions and tx hashes are deterministic.
