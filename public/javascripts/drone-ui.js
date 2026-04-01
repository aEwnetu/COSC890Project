(function () {
  function prettyJson(value) {
    return JSON.stringify(value, null, 2);
  }

  async function getJson(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return response.json();
  }

  async function initDatasetPage() {
    const form = document.getElementById('dataset-filter');
    const tbody = document.getElementById('dataset-results');
    if (!form || !tbody) {
      return;
    }

    async function searchFlights() {
      const params = new URLSearchParams({
        location: document.getElementById('location').value,
        model: document.getElementById('model').value,
        startDate: document.getElementById('startDate').value,
        endDate: document.getElementById('endDate').value,
      });

      const payload = await getJson(`/api/flights?${params.toString()}`);
      tbody.innerHTML = '';

      payload.rows.slice(0, 200).forEach((row) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${row.flight_id || ''}</td>
          <td>${row.timestamp || ''}</td>
          <td>${row.department || ''}</td>
          <td>${row.drone_make_model || ''}</td>
          <td>${row.location_area_surveyed || ''}</td>
          <td><code>${row.txHash || ''}</code></td>
        `;
        tbody.appendChild(tr);
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      searchFlights().catch((err) => {
        tbody.innerHTML = `<tr><td colspan="6">${err.message}</td></tr>`;
      });
    });

    searchFlights();
  }

  async function initBlocksPage() {
    const list = document.getElementById('block-list');
    const detail = document.getElementById('block-detail');
    if (!list || !detail) {
      return;
    }

    const payload = await getJson('/api/chain');
    list.innerHTML = '';

    payload.chain.forEach((block) => {
      const item = document.createElement('button');
      item.className = 'list-group-item';
      item.textContent = `#${block.index} | tx=${block.txCount} | ${block.blockHash.slice(0, 14)}...`;
      item.addEventListener('click', async function () {
        const blockData = await getJson(`/api/block/${block.blockHash}`);
        detail.textContent = prettyJson(blockData.block);
      });
      list.appendChild(item);
    });
  }

  function initVerifyPage() {
    const form = document.getElementById('verify-form');
    const output = document.getElementById('verify-result');
    if (!form || !output) {
      return;
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      try {
        const txHash = document.getElementById('verify-txhash').value.trim();
        const proofRaw = document.getElementById('verify-proof').value;
        const proof = JSON.parse(proofRaw);

        const payload = await getJson('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txHash: txHash, proof: proof }),
        });

        output.textContent = prettyJson(payload);
      } catch (err) {
        output.textContent = `Verification failed: ${err.message}`;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initDatasetPage().catch(function () {});
    initBlocksPage().catch(function () {});
    initVerifyPage();
  });
})();
