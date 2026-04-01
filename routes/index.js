var express = require('express');
var router = express.Router();
var { LedgerService } = require('../src/services/ledgerService');

var ledger = new LedgerService();

router.get('/', function(req, res, next) {
  ledger.reload();
  var headers = ledger.getChainHeaders();
  res.render('index', {
    page: 'home',
    blockCount: headers.length,
    txCount: headers.reduce(function(acc, block) { return acc + (block.txCount || 0); }, 0),
  });
});

router.get('/dataset', function(req, res, next) {
  res.render('dataset', { page: 'dataset' });
});

router.get('/blocks', function(req, res, next) {
  res.render('blocks', { page: 'blocks' });
});

router.get('/verify', function(req, res, next) {
  res.render('verify', { page: 'verify' });
});

router.get('/api/chain', function(req, res, next) {
  ledger.reload();
  res.json({ chain: ledger.getChainHeaders() });
});

router.get('/api/block/:hash', function(req, res, next) {
  ledger.reload();
  var block = ledger.getBlock(req.params.hash);
  if (!block) {
    return res.status(404).json({ error: 'Block not found' });
  }
  res.json({ block: block });
});

router.get('/api/tx/:txHash', function(req, res, next) {
  ledger.reload();
  var found = ledger.getTransaction(req.params.txHash);
  if (!found) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  res.json(found);
});

router.get('/api/proof/:txHash', function(req, res, next) {
  ledger.reload();
  var proof = ledger.getProof(req.params.txHash);
  if (!proof) {
    return res.status(404).json({ error: 'Proof not found' });
  }
  res.json(proof);
});

router.post('/api/verify', function(req, res, next) {
  ledger.reload();
  var txHash = req.body.txHash;
  var proof = req.body.proof;
  if (!txHash || !proof) {
    return res.status(400).json({ valid: false, reason: 'txHash and proof are required' });
  }
  res.json(ledger.verify(txHash, proof));
});

router.get('/api/flights', function(req, res, next) {
  ledger.reload();
  var rows = ledger.searchFlights({
    location: req.query.location,
    model: req.query.model,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  });
  res.json({ rows: rows });
});

module.exports = router;
