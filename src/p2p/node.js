const express = require('express');
const bodyParser = require('body-parser');
const { Blockchain } = require('../chain/blockchain');
const { hashBlockHeader, mineBlock } = require('../chain/block');
const { requestJson } = require('../utils/http');
const { ensureDefaultRoles } = require('../crypto/keys');
const { signHash } = require('../crypto/signing');

class P2PNode {
  constructor(options) {
    this.port = options.port;
    this.peers = options.peers || [];
    this.blockchain = new Blockchain({ difficulty: options.difficulty || 2, blockSize: 1 });
    this.roles = ensureDefaultRoles();
  }

  buildAuditTx(note) {
    const tx = {
      flight_id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      department: 'City Auditor',
      drone_make_model: 'N/A',
      faa_drone_reg: 'N/A',
      pilot_certificate: 'N/A',
      location_area_surveyed: 'N/A',
      street_address_area_surveyed: 'N/A',
      authorized_use: note || 'audit-event',
      source_url: 'local-node',
      snapshot_hash: 'local-node',
    };

    tx.canonicalTxJson = JSON.stringify(tx);
    tx.txHash = require('../tx/normalize').sha256(tx.canonicalTxJson);
    tx.issuerPublicKey = this.roles.auditor.publicKey;
    tx.signature = signHash(this.roles.auditor.privateKey, tx.txHash);
    return tx;
  }

  acceptBlock(candidateBlock) {
    const prev = this.blockchain.chain[this.blockchain.chain.length - 1];
    const expectedIndex = prev.index + 1;

    if (candidateBlock.index !== expectedIndex || candidateBlock.prevHash !== prev.blockHash) {
      return false;
    }

    const recomputedHash = hashBlockHeader(candidateBlock);
    if (recomputedHash !== candidateBlock.blockHash) {
      return false;
    }

    this.blockchain.chain.push(candidateBlock);
    return true;
  }

  async broadcastBlock(block) {
    await Promise.all(
      this.peers.map(async (peer) => {
        try {
          await requestJson(`${peer}/internal/block`, 'POST', { block });
        } catch (err) {
          // ignore peer failures in local simulation
        }
      })
    );
  }

  async syncFromPeers(extraPeers = []) {
    const peers = [...new Set([...this.peers, ...extraPeers])];
    const candidates = [];

    await Promise.all(
      peers.map(async (peer) => {
        try {
          const remote = await requestJson(`${peer}/internal/chain`);
          if (remote.chain) {
            candidates.push(remote.chain);
          }
        } catch (err) {
          // ignore unavailable peers
        }
      })
    );

    if (candidates.length > 0) {
      this.blockchain.resolveFork(candidates);
    }

    return this.blockchain.chain;
  }

  start() {
    const app = express();
    app.use(bodyParser.json());

    app.get('/internal/chain', (req, res) => {
      res.json({ chain: this.blockchain.chain });
    });

    app.get('/internal/blocks', (req, res) => {
      const from = Number(req.query.from || 0);
      res.json({ blocks: this.blockchain.chain.slice(from) });
    });

    app.post('/internal/block', (req, res) => {
      const accepted = this.acceptBlock(req.body.block);
      res.json({ accepted });
    });

    app.post('/internal/mine', async (req, res) => {
      const tx = this.buildAuditTx((req.body && req.body.note) || 'audit');
      const prev = this.blockchain.chain[this.blockchain.chain.length - 1];
      const block = mineBlock({
        index: prev.index + 1,
        timestamp: new Date().toISOString(),
        prevHash: prev.blockHash,
        difficulty: this.blockchain.difficulty,
        transactions: [tx],
      });

      this.blockchain.chain.push(block);
      await this.broadcastBlock(block);
      res.json({ mined: true, blockHash: block.blockHash });
    });

    app.post('/internal/sync', async (req, res) => {
      const peers = (req.body && req.body.peers) || [];
      const chain = await this.syncFromPeers(peers);
      res.json({ synced: true, chainLength: chain.length });
    });

    app.listen(this.port, () => {
      console.log(`P2P node listening on ${this.port}`);
    });
  }
}

module.exports = {
  P2PNode,
};
