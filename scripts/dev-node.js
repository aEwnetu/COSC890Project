#!/usr/bin/env node
const { P2PNode } = require('../src/p2p/node');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const port = Number(args.port || process.env.PORT || 3001);
const peers = (args.peers || process.env.PEERS || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

const node = new P2PNode({ port, peers, difficulty: Number(process.env.CHAIN_DIFFICULTY || 2) });
node.start();
