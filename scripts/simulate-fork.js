#!/usr/bin/env node
const { requestJson } = require('../src/utils/http');

async function main() {
  const node1 = 'http://localhost:3001';
  const node2 = 'http://localhost:3002';
  const node3 = 'http://localhost:3003';

  await requestJson(`${node1}/internal/mine`, 'POST', { note: 'node1 fork branch A' });
  await requestJson(`${node2}/internal/mine`, 'POST', { note: 'node2 fork branch B' });
  await requestJson(`${node2}/internal/mine`, 'POST', { note: 'node2 extends branch B' });

  await requestJson(`${node1}/internal/sync`, 'POST', { peers: [node2, node3] });
  await requestJson(`${node3}/internal/sync`, 'POST', { peers: [node1, node2] });

  const final1 = await requestJson(`${node1}/internal/chain`);
  const final2 = await requestJson(`${node2}/internal/chain`);
  const final3 = await requestJson(`${node3}/internal/chain`);

  console.log('Node 1 blocks:', final1.chain.length);
  console.log('Node 2 blocks:', final2.chain.length);
  console.log('Node 3 blocks:', final3.chain.length);
  console.log('Fork simulation complete. Nodes should converge to highest-work chain.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
