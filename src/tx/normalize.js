const crypto = require('crypto');

const CANONICAL_RULES = {
  keyOrdering: 'Lexicographic ascending keys at every object level',
  whitespace: 'No extra whitespace; JSON.stringify output only',
  timestamps: 'Normalize to UTC ISO-8601 when parseable',
  missingValues: 'Convert null/undefined to empty string',
};

const FIELD_CANDIDATES = {
  flight_id: ['flight_id', '_id', 'id', 'row_id', 'uav_flight_id'],
  timestamp: ['timestamp', 'date_time', 'flight_date', 'datetime', 'created_at'],
  department: ['department', 'city_department', 'agency'],
  drone_make_model: ['drone_make_model', 'make_model', 'drone_model', 'drone_type'],
  faa_drone_reg: ['faa_drone_reg', 'faa_registration', 'drone_registration'],
  pilot_certificate: ['pilot_certificate', 'pilot_cert', 'certificate_number'],
  location_area_surveyed: ['location_area_surveyed', 'location', 'area_surveyed'],
  street_address_area_surveyed: ['street_address_area_surveyed', 'street_address', 'address'],
  authorized_use: ['authorized_use', 'purpose', 'flight_purpose', 'use_case'],
};

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function pickValue(record, candidates) {
  const normalizeKey = (key) => String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
  const recordEntries = Object.keys(record).map((existingKey) => ({
    key: existingKey,
    norm: normalizeKey(existingKey),
  }));

  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(record, key) && record[key] !== null && record[key] !== undefined) {
      return record[key];
    }

    const normalizedCandidate = normalizeKey(key);
    const matched = recordEntries.find((entry) => entry.norm === normalizedCandidate);
    if (matched && record[matched.key] !== null && record[matched.key] !== undefined) {
      return record[matched.key];
    }
  }

  return '';
}

function normalizeTimestamp(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  return String(value).trim();
}

function normalizeScalar(value) {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string') {
    return value.trim().replace(/\s+/g, ' ');
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  return String(value).trim();
}

function sortObject(value) {
  if (Array.isArray(value)) {
    return value.map(sortObject);
  }

  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortObject(value[key]);
        return acc;
      }, {});
  }

  return value;
}

function canonicalStringify(value) {
  return JSON.stringify(sortObject(value));
}

function normalizeRecord(record, options = {}) {
  const snapshotHash = options.snapshotHash || '';
  const sourceUrl = options.sourceUrl || '';
  const rowIndex = Number.isInteger(options.rowIndex) ? options.rowIndex : 0;

  let derivedFlightId = normalizeScalar(pickValue(record, FIELD_CANDIDATES.flight_id));
  if (!derivedFlightId) {
    const seed = (snapshotHash || 'snapshot').slice(0, 12);
    derivedFlightId = `${seed}-${String(rowIndex).padStart(6, '0')}`;
  }

  const canonicalTx = {
    flight_id: derivedFlightId,
    timestamp: normalizeTimestamp(pickValue(record, FIELD_CANDIDATES.timestamp)),
    department: normalizeScalar(pickValue(record, FIELD_CANDIDATES.department)),
    drone_make_model: normalizeScalar(pickValue(record, FIELD_CANDIDATES.drone_make_model)),
    faa_drone_reg: normalizeScalar(pickValue(record, FIELD_CANDIDATES.faa_drone_reg)),
    pilot_certificate: normalizeScalar(pickValue(record, FIELD_CANDIDATES.pilot_certificate)),
    location_area_surveyed: normalizeScalar(pickValue(record, FIELD_CANDIDATES.location_area_surveyed)),
    street_address_area_surveyed: normalizeScalar(pickValue(record, FIELD_CANDIDATES.street_address_area_surveyed)),
    authorized_use: normalizeScalar(pickValue(record, FIELD_CANDIDATES.authorized_use)),
    source_url: sourceUrl,
    snapshot_hash: snapshotHash,
  };

  const canonicalTxJson = canonicalStringify(canonicalTx);
  const txHash = sha256(canonicalTxJson);

  return {
    ...canonicalTx,
    canonicalTxJson,
    txHash,
  };
}

module.exports = {
  CANONICAL_RULES,
  canonicalStringify,
  normalizeRecord,
  normalizeTimestamp,
  sha256,
  sortObject,
};
