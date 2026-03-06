// Comparison panel - injected into the active tab
// Renders all 8 categories in a structured overlay
(async function () {
  // Toggle: remove if already open
  const existing = document.getElementById('tc-panel-overlay');
  if (existing) { existing.remove(); return; }

  const { properties = [] } = await chrome.storage.local.get('properties');
  if (properties.length < 2) return;

  const cols = properties.length;
  const gridCols = `180px repeat(${cols}, 1fr)`;

  const overlay = document.createElement('div');
  overlay.id = 'tc-panel-overlay';

  const panel = document.createElement('div');
  panel.id = 'tc-panel';

  // -- Header --
  panel.innerHTML = `
    <div class="tc-header">
      <h2>Property Comparison (${cols} properties)</h2>
      <button class="tc-close" id="tc-close-btn">&times;</button>
    </div>
  `;

  // -- Quick Summary --
  panel.appendChild(buildSummary(properties));

  // -- 1. Property Overview --
  panel.appendChild(buildCategory('Property Overview', '\u{1F3E8}', [
    { label: 'Property', values: properties.map(p => `<strong>${esc(p.name)}</strong><a class="tc-property-link" href="${esc(p.url)}" target="_blank">${esc(p.site)} &rarr;</a>`) },
    { label: 'Type', values: properties.map(p => p.propertyType || 'N/A'), highlight: 'text' },
    { label: 'Star Rating', values: properties.map(p => p.starRating || 'N/A'), highlight: 'rating' },
    { label: 'Guest Score', values: properties.map(p => p.guestScore || 'N/A'), highlight: 'rating' },
    { label: 'Reviews', values: properties.map(p => p.reviewCount || 'N/A'), highlight: 'rating' },
    { label: 'Address', values: properties.map(p => p.address || 'N/A'), highlight: 'none' },
  ], cols, gridCols));

  // -- 2. Pricing --
  panel.appendChild(buildCategory('Pricing', '\uD83D\uDCB0', [
    { label: 'Nightly Rate', values: properties.map(p => p.nightlyPrice || 'N/A'), highlight: 'price' },
    { label: 'Total Price', values: properties.map(p => p.totalPrice || 'N/A'), highlight: 'price' },
    { label: 'Taxes & Fees', values: properties.map(p => p.taxesAndFees || 'N/A'), highlight: 'price' },
    { label: '$/Night After Tax', values: properties.map(p => p.pricePerNightAfterTax || 'N/A'), highlight: 'price' },
  ], cols, gridCols));

  // -- 3. Fees & Charges --
  panel.appendChild(buildCategory('Fees & Charges', '\uD83D\uDCCB', [
    { label: 'Resort Fee', values: properties.map(p => p.fees?.resortFee || 'N/A'), highlight: 'fee' },
    { label: 'Destination Fee', values: properties.map(p => p.fees?.destinationFee || 'N/A'), highlight: 'fee' },
    { label: 'Parking Fee', values: properties.map(p => {
      let v = p.fees?.parkingFee || 'N/A';
      if (p.fees?.parkingType) v += ` (${p.fees.parkingType})`;
      return v;
    }), highlight: 'fee' },
    { label: 'Cleaning Fee', values: properties.map(p => p.fees?.cleaningFee || 'N/A'), highlight: 'fee' },
    { label: 'Pet Fee', values: properties.map(p => p.fees?.petFee || 'N/A'), highlight: 'fee' },
    { label: 'Early Check-in Fee', values: properties.map(p => p.fees?.earlyCheckInFee || 'N/A'), highlight: 'fee' },
    { label: 'Late Check-out Fee', values: properties.map(p => p.fees?.lateCheckOutFee || 'N/A'), highlight: 'fee' },
  ], cols, gridCols));

  // -- 4. Room Details --
  panel.appendChild(buildCategory('Room Details', '\uD83D\uDECF\uFE0F', [
    { label: 'Room Type', values: properties.map(p => p.roomType || 'N/A'), highlight: 'text' },
    { label: 'Bed Type', values: properties.map(p => p.bedType || 'N/A'), highlight: 'text' },
    { label: 'Max Occupancy', values: properties.map(p => p.maxOccupancy ? p.maxOccupancy + ' guests' : 'N/A'), highlight: 'rating' },
    { label: 'Room Size', values: properties.map(p => p.roomSize || 'N/A'), highlight: 'rating' },
    { label: 'Kitchen', values: properties.map(p => p.hasKitchen || 'N/A'), highlight: 'yesno' },
    { label: 'Balcony / Patio', values: properties.map(p => p.hasBalcony || 'N/A'), highlight: 'yesno' },
    { label: 'View', values: properties.map(p => p.viewType || 'N/A'), highlight: 'text' },
  ], cols, gridCols));

  // -- 5. Amenities - Property --
  panel.appendChild(buildCategory('Amenities - Property', '\u{1F3D6}\uFE0F', [
    { label: 'Pool', values: properties.map(p => p.propertyAmenities?.pool || 'N/A'), highlight: 'yesno' },
    { label: 'Hot Tub', values: properties.map(p => p.propertyAmenities?.hotTub || 'N/A'), highlight: 'yesno' },
    { label: 'Fitness Center', values: properties.map(p => p.propertyAmenities?.fitnessCenter || 'N/A'), highlight: 'yesno' },
    { label: 'WiFi', values: properties.map(p => p.propertyAmenities?.wifi || 'N/A'), highlight: 'yesno' },
    { label: 'Free WiFi', values: properties.map(p => p.propertyAmenities?.wifiFree || 'N/A'), highlight: 'yesno' },
    { label: 'Restaurant', values: properties.map(p => p.propertyAmenities?.restaurant || 'N/A'), highlight: 'yesno' },
    { label: 'Bar / Lounge', values: properties.map(p => p.propertyAmenities?.bar || 'N/A'), highlight: 'yesno' },
    { label: 'Spa', values: properties.map(p => p.propertyAmenities?.spa || 'N/A'), highlight: 'yesno' },
    { label: 'Business Center', values: properties.map(p => p.propertyAmenities?.businessCenter || 'N/A'), highlight: 'yesno' },
    { label: 'Laundry', values: properties.map(p => p.propertyAmenities?.laundry || 'N/A'), highlight: 'yesno' },
    { label: 'Golf Course', values: properties.map(p => p.propertyAmenities?.golfCourse || 'N/A'), highlight: 'yesno' },
    { label: 'Kids Activities', values: properties.map(p => p.propertyAmenities?.kidsActivities || 'N/A'), highlight: 'yesno' },
  ], cols, gridCols));

  // -- 6. Amenities - Room --
  panel.appendChild(buildCategory('Amenities - Room', '\uD83D\uDECB\uFE0F', [
    { label: 'Air Conditioning', values: properties.map(p => p.roomAmenities?.airConditioning || 'N/A'), highlight: 'yesno' },
    { label: 'TV', values: properties.map(p => p.roomAmenities?.tv || 'N/A'), highlight: 'yesno' },
    { label: 'Coffee Maker', values: properties.map(p => p.roomAmenities?.coffeeMaker || 'N/A'), highlight: 'yesno' },
    { label: 'Refrigerator', values: properties.map(p => p.roomAmenities?.refrigerator || 'N/A'), highlight: 'yesno' },
    { label: 'Microwave', values: properties.map(p => p.roomAmenities?.microwave || 'N/A'), highlight: 'yesno' },
    { label: 'Kitchenette / Stovetop', values: properties.map(p => p.roomAmenities?.kitchenetteStovetop || 'N/A'), highlight: 'yesno' },
    { label: 'Washer / Dryer', values: properties.map(p => p.roomAmenities?.washerDryer || 'N/A'), highlight: 'yesno' },
    { label: 'Safe', values: properties.map(p => p.roomAmenities?.safe || 'N/A'), highlight: 'yesno' },
    { label: 'Iron / Ironing Board', values: properties.map(p => p.roomAmenities?.ironIroningBoard || 'N/A'), highlight: 'yesno' },
  ], cols, gridCols));

  // -- 7. Policies --
  panel.appendChild(buildCategory('Policies', '\uD83D\uDCC4', [
    { label: 'Check-in', values: properties.map(p => p.policies?.checkIn || 'N/A'), highlight: 'text' },
    { label: 'Check-out', values: properties.map(p => p.policies?.checkOut || 'N/A'), highlight: 'text' },
    { label: 'Cancellation', values: properties.map(p => p.policies?.cancellation || 'N/A'), highlight: 'cancellation' },
    { label: 'Payment', values: properties.map(p => p.policies?.paymentPolicy || 'N/A'), highlight: 'text' },
    { label: 'Pet Policy', values: properties.map(p => p.policies?.petPolicy || 'N/A'), highlight: 'text' },
    { label: 'Smoking', values: properties.map(p => p.policies?.smokingPolicy || 'N/A'), highlight: 'text' },
    { label: 'Min Age', values: properties.map(p => p.policies?.ageRestriction || 'N/A'), highlight: 'text' },
    { label: 'Extra Guests', values: properties.map(p => p.policies?.extraGuestPolicy || 'N/A'), highlight: 'text' },
  ], cols, gridCols));

  // -- 8. Location --
  panel.appendChild(buildCategory('Location', '\uD83D\uDCCD', [
    { label: 'Neighborhood', values: properties.map(p => p.location?.neighborhood || 'N/A'), highlight: 'none' },
    { label: 'Nearby Attractions', values: properties.map(p => p.location?.nearbyAttractions || 'N/A'), highlight: 'none' },
    { label: 'Airport Distance', values: properties.map(p => p.location?.airportDistance || 'N/A'), highlight: 'none' },
    { label: 'Walk Score', values: properties.map(p => p.location?.walkScore || 'N/A'), highlight: 'none' },
  ], cols, gridCols));

  // -- Legend --
  panel.appendChild(buildLegend());

  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  // Close handlers
  document.getElementById('tc-close-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.addEventListener('keydown', function handler(e) {
    if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', handler); }
  });
})();

// --- Build a category section with grid ---
function buildCategory(title, icon, rows, cols, gridCols) {
  const section = document.createElement('div');
  section.className = 'tc-category';

  const titleEl = document.createElement('div');
  titleEl.className = 'tc-category-title';
  titleEl.innerHTML = `<span class="tc-category-icon">${icon}</span> ${title}`;
  section.appendChild(titleEl);

  const grid = document.createElement('div');
  grid.className = 'tc-grid';
  grid.style.gridTemplateColumns = gridCols;

  for (const row of rows) {
    const labelCell = document.createElement('div');
    labelCell.className = 'tc-grid-label';
    labelCell.textContent = row.label;
    grid.appendChild(labelCell);

    const highlights = computeHighlights(row.values, row.highlight);
    row.values.forEach((val, i) => {
      const cell = document.createElement('div');
      cell.className = `tc-grid-cell ${highlights[i]}`;
      cell.innerHTML = val || 'N/A';
      grid.appendChild(cell);
    });
  }

  section.appendChild(grid);
  return section;
}

// --- Compute highlight classes for a row of values ---
function computeHighlights(values, type) {
  if (!type || type === 'none') return values.map(() => '');

  // Yes/No highlighting: "Yes" is good (green), "No" is a gap (red-ish)
  if (type === 'yesno') {
    const normalized = values.map(v => (v || '').toLowerCase().trim());
    const hasYes = normalized.some(v => v === 'yes' || v === 'full kitchen' || v === 'kitchenette');
    const hasNo = normalized.some(v => v === 'no');
    if (!hasYes || !hasNo) return values.map(() => ''); // all same, no highlight
    return normalized.map(v => {
      if (v === 'yes' || v === 'full kitchen' || v === 'kitchenette') return 'tc-highlight-unique';
      if (v === 'no') return 'tc-highlight-missing';
      return '';
    });
  }

  // Cancellation: free is best, non-refundable is worst
  if (type === 'cancellation') {
    return values.map(v => {
      const vl = (v || '').toLowerCase();
      if (vl.includes('free cancellation')) return 'tc-highlight-best';
      if (vl.includes('non-refundable')) return 'tc-highlight-worst';
      return '';
    });
  }

  // Text-based diff: highlight when values differ
  if (type === 'text') {
    const nonEmpty = values.filter(v => v && v !== 'N/A');
    const unique = new Set(nonEmpty.map(v => v.toLowerCase().trim()));
    if (unique.size <= 1) return values.map(v => (!v || v === 'N/A') ? 'tc-highlight-missing' : '');
    return values.map(v => {
      if (!v || v === 'N/A') return 'tc-highlight-missing';
      return 'tc-highlight-diff';
    });
  }

  // Numeric comparisons (price, fee, rating)
  const parsed = values.map(v => {
    if (!v || v === 'N/A' || v === 'Not charged' || v === 'Not listed' || v === 'Free') return null;
    const num = parseFloat(v.replace(/[^0-9.]/g, ''));
    return isNaN(num) ? null : num;
  });

  // Special case: "Free" and "Not charged" are best for fees
  if (type === 'fee') {
    const hasFree = values.some(v => v === 'Free' || v === 'Not charged');
    if (hasFree) {
      return values.map((v, i) => {
        if (v === 'Free' || v === 'Not charged') return 'tc-highlight-best';
        if (parsed[i] !== null) return 'tc-highlight-worst';
        if (!v || v === 'N/A') return 'tc-highlight-missing';
        return '';
      });
    }
  }

  const validNums = parsed.filter(n => n !== null);
  if (validNums.length < 2) {
    const nonEmpty = values.filter(v => v && v !== 'N/A' && v !== 'Not charged');
    const unique = new Set(nonEmpty.map(v => v.toLowerCase().trim()));
    if (unique.size > 1) {
      return values.map(v => (v && v !== 'N/A') ? 'tc-highlight-diff' : 'tc-highlight-missing');
    }
    return values.map(v => (!v || v === 'N/A') ? 'tc-highlight-missing' : '');
  }

  const min = Math.min(...validNums);
  const max = Math.max(...validNums);
  if (min === max) return values.map(() => '');

  return parsed.map(num => {
    if (num === null) return 'tc-highlight-missing';
    if (type === 'rating') {
      if (num === max) return 'tc-highlight-best';
      if (num === min) return 'tc-highlight-worst';
      return '';
    }
    // For prices/fees, lower is better
    if (num === min) return 'tc-highlight-best';
    if (num === max) return 'tc-highlight-worst';
    return '';
  });
}

// --- Quick Summary ---
function buildSummary(properties) {
  const section = document.createElement('div');
  section.className = 'tc-summary';

  const title = document.createElement('h3');
  title.textContent = 'Quick Summary';
  section.appendChild(title);

  const insights = [];

  // Cheapest nightly rate
  const withPrices = properties.map(p => ({
    name: p.name,
    price: parseFloat((p.nightlyPrice || '').replace(/[^0-9.]/g, '')),
  })).filter(p => !isNaN(p.price));

  if (withPrices.length >= 2) {
    withPrices.sort((a, b) => a.price - b.price);
    const diff = (withPrices[withPrices.length - 1].price - withPrices[0].price).toFixed(2);
    insights.push(`Lowest nightly rate: <strong>${esc(withPrices[0].name)}</strong>. Price spread: $${diff}/night.`);
  }

  // Fee warnings
  const feeTypes = ['resortFee', 'destinationFee', 'parkingFee', 'cleaningFee', 'petFee'];
  const chargedFees = [];
  for (const ft of feeTypes) {
    const label = ft.replace(/([A-Z])/g, ' $1').trim();
    const hasCharge = properties.some(p => {
      const v = p.fees?.[ft] || '';
      return v && v !== 'N/A' && v !== 'Not charged' && v !== 'Free';
    });
    if (hasCharge) chargedFees.push(label);
  }
  if (chargedFees.length > 0) {
    insights.push(`Watch for extra charges: <strong>${chargedFees.join(', ')}</strong>.`);
  }

  // Cancellation differences
  const cancellations = properties.map(p => p.policies?.cancellation || '').filter(Boolean);
  const hasFreeCx = cancellations.some(c => c.toLowerCase().includes('free'));
  const hasNonRef = cancellations.some(c => c.toLowerCase().includes('non-refundable'));
  if (hasFreeCx && hasNonRef) {
    insights.push('Cancellation policies differ: some offer <strong>free cancellation</strong>, others are <strong>non-refundable</strong>.');
  }

  // Amenity gaps
  const amenityKeys = Object.keys(properties[0]?.propertyAmenities || {});
  const diffs = amenityKeys.filter(key => {
    const vals = properties.map(p => p.propertyAmenities?.[key]);
    return new Set(vals).size > 1;
  });
  if (diffs.length > 0) {
    insights.push(`<strong>${diffs.length}</strong> property amenities differ (e.g., ${diffs.slice(0, 3).map(d => d.replace(/([A-Z])/g, ' $1').trim().toLowerCase()).join(', ')}).`);
  }

  if (insights.length === 0) {
    insights.push('Add more properties for richer comparisons.');
  }

  const p = document.createElement('p');
  p.innerHTML = insights.join('<br>');
  section.appendChild(p);

  return section;
}

// --- Legend ---
function buildLegend() {
  const legend = document.createElement('div');
  legend.className = 'tc-legend';
  const items = [
    { color: '#d4edda', label: 'Best value / Available' },
    { color: '#f8d7da', label: 'Highest cost / Worst' },
    { color: '#fff3cd', label: 'Values differ' },
    { color: '#cce5ff', label: 'Has feature' },
    { color: '#f8f9fa', label: 'Not available / Missing' },
  ];
  items.forEach(({ color, label }) => {
    const item = document.createElement('div');
    item.className = 'tc-legend-item';
    item.innerHTML = `<span class="tc-legend-swatch" style="background:${color};border:1px solid #dee2e6;"></span>${label}`;
    legend.appendChild(item);
  });
  return legend;
}

// --- Utilities ---
function esc(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
