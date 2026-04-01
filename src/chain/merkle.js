const { sha256 } = require('../tx/normalize');

function pairHash(left, right) {
  return sha256(`${left}${right}`);
}

function buildMerkleLevels(txHashes) {
  if (!txHashes || txHashes.length === 0) {
    return [['0'.repeat(64)]];
  }

  const levels = [txHashes.slice()];
  while (levels[levels.length - 1].length > 1) {
    const current = levels[levels.length - 1];
    const next = [];

    for (let i = 0; i < current.length; i += 2) {
      const left = current[i];
      const right = current[i + 1] || current[i];
      next.push(pairHash(left, right));
    }

    levels.push(next);
  }

  return levels;
}

function getMerkleRoot(txHashes) {
  const levels = buildMerkleLevels(txHashes);
  return levels[levels.length - 1][0];
}

function getMerkleProof(txHashes, targetHash) {
  const levels = buildMerkleLevels(txHashes);
  let index = levels[0].indexOf(targetHash);

  if (index === -1) {
    return null;
  }

  const proof = [];
  for (let levelIndex = 0; levelIndex < levels.length - 1; levelIndex += 1) {
    const level = levels[levelIndex];
    const isRightNode = index % 2 === 1;
    const pairIndex = isRightNode ? index - 1 : index + 1;
    const siblingHash = level[pairIndex] || level[index];

    proof.push({
      position: isRightNode ? 'left' : 'right',
      hash: siblingHash,
    });

    index = Math.floor(index / 2);
  }

  return proof;
}

function verifyMerkleProof(targetHash, proof, expectedRoot) {
  if (!proof || !Array.isArray(proof)) {
    return false;
  }

  let rolling = targetHash;
  for (const step of proof) {
    if (step.position === 'left') {
      rolling = pairHash(step.hash, rolling);
    } else {
      rolling = pairHash(rolling, step.hash);
    }
  }

  return rolling === expectedRoot;
}

module.exports = {
  buildMerkleLevels,
  getMerkleProof,
  getMerkleRoot,
  verifyMerkleProof,
};
