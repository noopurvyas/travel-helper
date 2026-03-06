const MAX_PROPERTIES = 5;

document.addEventListener('DOMContentLoaded', () => {
  loadProperties();

  document.getElementById('btn-add').addEventListener('click', addProperty);
  document.getElementById('btn-compare').addEventListener('click', openComparison);
  document.getElementById('btn-clear').addEventListener('click', clearAll);
});

async function loadProperties() {
  const { properties = [] } = await chrome.storage.local.get('properties');
  renderList(properties);
}

function renderList(properties) {
  const list = document.getElementById('property-list');
  const count = document.getElementById('count');
  const btnCompare = document.getElementById('btn-compare');
  const btnAdd = document.getElementById('btn-add');

  count.textContent = properties.length;
  btnCompare.disabled = properties.length < 2;
  btnAdd.disabled = properties.length >= MAX_PROPERTIES;

  list.innerHTML = '';
  properties.forEach((prop, i) => {
    const item = document.createElement('div');
    item.className = 'property-item';
    item.innerHTML = `
      <div class="property-info">
        <div class="property-name" title="${escapeHtml(prop.name)}">${escapeHtml(prop.name)}</div>
        <div class="property-site">${escapeHtml(prop.site)}${prop.starRating ? ' &middot; ' + escapeHtml(prop.starRating) : ''}</div>
      </div>
      <div class="property-price">${escapeHtml(prop.totalPrice || prop.nightlyPrice || 'N/A')}</div>
      <button class="btn-remove" data-index="${i}" title="Remove">&times;</button>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', (e) => removeProperty(parseInt(e.target.dataset.index)));
  });
}

async function addProperty() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return showStatus('No active tab found.', 'error');

  showStatus('Extracting property data...', 'info');

  try {
    // Ensure content script is injected
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/content.js']
    });

    // Retry extraction with delay to let SPA content render
    let property = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => window.__travelComparator_extractProperty?.()
      });
      property = result?.result;
      // Check if we got meaningful data (not just empty defaults)
      if (property && property.name && property.name !== document.title &&
          (property.nightlyPrice || property.totalPrice || property.guestScore)) {
        break;
      }
      // Wait for SPA content to load before retrying
      await new Promise(r => setTimeout(r, 1500));
      // Force re-extract on retry (clear loaded flag so script re-scans)
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => { window.__travelComparator_loaded = false; }
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
    }

    if (!property) {
      return showStatus('Could not extract property data. Make sure you are on a property detail page.', 'error');
    }

    await saveProperty(property);
  } catch (err) {
    showStatus('Error: ' + err.message, 'error');
  }
}

async function saveProperty(property) {
  const { properties = [] } = await chrome.storage.local.get('properties');
  if (properties.length >= MAX_PROPERTIES) {
    return showStatus('Maximum 5 properties reached. Remove one first.', 'error');
  }
  if (properties.some(p => p.url === property.url)) {
    return showStatus('This property is already added.', 'info');
  }
  properties.push(property);
  await chrome.storage.local.set({ properties });
  renderList(properties);
  showStatus('Property added!', 'success');
}

async function removeProperty(index) {
  const { properties = [] } = await chrome.storage.local.get('properties');
  properties.splice(index, 1);
  await chrome.storage.local.set({ properties });
  renderList(properties);
}

async function clearAll() {
  await chrome.storage.local.set({ properties: [] });
  renderList([]);
  showStatus('All properties cleared.', 'info');
}

async function openComparison() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  // Inject the comparison panel into the active tab
  try {
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ['content/panel.css']
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/panel.js']
    });
    // Close popup so user can see the panel
    window.close();
  } catch (err) {
    showStatus('Error opening comparison: ' + err.message, 'error');
  }
}

function showStatus(msg, type) {
  const el = document.getElementById('status-msg');
  el.textContent = msg;
  el.className = `status ${type}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
