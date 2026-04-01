#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { parse: parseCsv } = require('csv-parse/sync');
const xml2js = require('xml2js');
const { normalizeRecord, sha256 } = require('../src/tx/normalize');
const { requestText } = require('../src/utils/http');

const DATASET_URLS = {
  csv: 'https://data.bloomington.in.gov/api/views/3a7f-6kb4/rows.csv?accessType=DOWNLOAD',
  json: 'https://data.bloomington.in.gov/api/views/3a7f-6kb4/rows.json?accessType=DOWNLOAD',
  xml: 'https://data.bloomington.in.gov/api/views/3a7f-6kb4/rows.xml?accessType=DOWNLOAD',
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const value = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true;
      args[key] = value;
    }
  }
  return args;
}

function extractXmlRows(node) {
  if (!node || typeof node !== 'object') {
    return [];
  }

  if (Array.isArray(node)) {
    return node.flatMap((item) => extractXmlRows(item));
  }

  const keys = Object.keys(node);
  if (keys.length > 2 && Object.values(node).every((v) => typeof v === 'string' || Array.isArray(v))) {
    return [Object.fromEntries(keys.map((k) => [k, Array.isArray(node[k]) ? node[k][0] : node[k]]))];
  }

  return keys.flatMap((key) => extractXmlRows(node[key]));
}

function parseRecordsByFormat(rawText, format) {
  if (format === 'csv') {
    return parseCsv(rawText, { columns: true, skip_empty_lines: true });
  }

  if (format === 'json') {
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed)) {
      return parsed;
    }

    if (Array.isArray(parsed.data) && Array.isArray(parsed.meta && parsed.meta.view && parsed.meta.view.columns)) {
      const columns = parsed.meta.view.columns.map((column) => column.fieldName || column.name || '');
      return parsed.data.map((row) => {
        if (!Array.isArray(row)) {
          return row;
        }

        const obj = {};
        for (let i = 0; i < columns.length; i += 1) {
          const key = columns[i];
          obj[key] = row[i];
        }
        return obj;
      });
    }

    if (Array.isArray(parsed.data)) {
      return parsed.data;
    }

    if (parsed.meta && Array.isArray(parsed.data)) {
      return parsed.data;
    }

    return [];
  }

  if (format === 'xml') {
    return xml2js.parseStringPromise(rawText, { explicitArray: true }).then((parsed) => extractXmlRows(parsed));
  }

  throw new Error(`Unsupported format: ${format}`);
}

async function loadRaw(source) {
  if (/^https?:\/\//i.test(source)) {
    return requestText(source);
  }

  return fs.readFileSync(path.resolve(source), 'utf8');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const format = (args.format || 'csv').toLowerCase();
  const sourceUrl = args.source || DATASET_URLS[format];

  if (!sourceUrl) {
    throw new Error(`No source provided for format '${format}'`);
  }

  const rawText = await loadRaw(sourceUrl);
  const now = new Date().toISOString().replace(/[:.]/g, '-');

  const rawDir = path.join(process.cwd(), 'data', 'raw');
  const processedDir = path.join(process.cwd(), 'data', 'processed');
  fs.mkdirSync(rawDir, { recursive: true });
  fs.mkdirSync(processedDir, { recursive: true });

  const rawPath = path.join(rawDir, `uav_flight_log_${format}_${now}.${format}`);
  fs.writeFileSync(rawPath, rawText, 'utf8');

  const snapshotHash = sha256(rawText);
  const maybeRecords = await parseRecordsByFormat(rawText, format);
  const records = Array.isArray(maybeRecords) ? maybeRecords : [];

  const normalized = records
    .map((record, index) => normalizeRecord(record, { sourceUrl, snapshotHash, rowIndex: index + 1 }))
    .filter((tx) => tx.flight_id || tx.timestamp);

  const out = {
    metadata: {
      sourceUrl,
      format,
      ingestedAt: new Date().toISOString(),
      snapshotHash,
      recordCount: normalized.length,
      canonicalization: 'sorted keys + normalized whitespace + UTC timestamps',
    },
    transactions: normalized,
  };

  const outputPath = path.join(processedDir, `transactions_${format}_${now}.json`);
  const latestPath = path.join(processedDir, 'transactions_latest.json');
  fs.writeFileSync(outputPath, JSON.stringify(out, null, 2));
  fs.writeFileSync(latestPath, JSON.stringify(out, null, 2));

  console.log(`Ingested ${normalized.length} records`);
  console.log(`Raw snapshot: ${rawPath}`);
  console.log(`Processed tx: ${outputPath}`);
  console.log(`Snapshot hash: ${snapshotHash}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
