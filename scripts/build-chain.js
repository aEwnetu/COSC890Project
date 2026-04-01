#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { Blockchain } = require('../src/chain/blockchain');
const { ensureDefaultRoles } = require('../src/crypto/keys');
const { signHash } = require('../src/crypto/signing');

function loadTransactions() {
  const filePath = path.join(process.cwd(), 'data', 'processed', 'transactions_latest.json');
  if (!fs.existsSync(filePath)) {
    throw new Error('Missing transactions_latest.json. Run npm run ingest:csv or npm run ingest:json first.');
  }

  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return parsed.transactions || [];
}

function main() {
  const roles = ensureDefaultRoles();
  const unsignedTx = loadTransactions();

  const signedTx = unsignedTx.map((tx) => {
    const signature = signHash(roles.cityIssuer.privateKey, tx.txHash);
    return {
      ...tx,
      issuerPublicKey: roles.cityIssuer.publicKey,
      signature,
    };
  });

  const blockchain = new Blockchain({ difficulty: Number(process.env.CHAIN_DIFFICULTY || 3), blockSize: Number(process.env.BLOCK_SIZE || 25) });
  blockchain.appendTransactions(signedTx);

  const validation = blockchain.validateChain();
  if (!validation.valid) {
    throw new Error(`Chain validation failed: ${validation.reason}`);
  }

  const chainDir = path.join(process.cwd(), 'data', 'chain');
  fs.mkdirSync(chainDir, { recursive: true });

  const payload = {
    generatedAt: new Date().toISOString(),
    chain: blockchain.chain,
    stats: {
      blockCount: blockchain.chain.length,
      txCount: signedTx.length,
      difficulty: blockchain.difficulty,
      validation,
    },
  };

  fs.writeFileSync(path.join(chainDir, 'ledger.json'), JSON.stringify(payload, null, 2));
  console.log(`Wrote chain with ${payload.stats.blockCount} blocks and ${payload.stats.txCount} transactions`);
}

main();
