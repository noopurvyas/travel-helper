// Property extraction logic for supported travel sites
// Data model covers 8 categories:
//   1. Property Overview  2. Pricing  3. Fees & Charges  4. Room Details
//   5. Amenities - Property  6. Amenities - Room  7. Policies  8. Location
(function () {
  if (window.__travelComparator_loaded) return;
  window.__travelComparator_loaded = true;

  function detectSite() {
    const host = location.hostname;
    if (host.includes('booking.com')) return 'booking';
    if (host.includes('hotels.com')) return 'hotels';
    if (host.includes('airbnb.com')) return 'airbnb';
    if (host.includes('expedia.com')) return 'expedia';
    if (host.includes('vrbo.com')) return 'vrbo';
    return null;
  }

  // --- Utility helpers ---

  function getText(selector) {
    const el = document.querySelector(selector);
    return el ? el.textContent.trim() : '';
  }

  function getTexts(selector) {
    return Array.from(document.querySelectorAll(selector)).map(el => el.textContent.trim()).filter(Boolean);
  }

  function extractPrice(text) {
    if (!text) return '';
    const match = text.match(/[\$\u20AC\u00A3]\s?[\d,]+\.?\d*/);
    return match ? match[0].replace(/\s/g, '') : text;
  }

  // Walk the DOM for text snippets containing keywords
  function findTextContent(keywords) {
    const results = {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent.trim().toLowerCase();
      for (const kw of keywords) {
        if (text.includes(kw.toLowerCase()) && text.length < 300) {
          const parentText = walker.currentNode.parentElement?.textContent.trim() || '';
          if (parentText.length < 300) {
            results[kw] = parentText;
          }
        }
      }
    }
    return results;
  }

  // Check if any text on the page mentions a keyword (returns boolean)
  function pageHas(keyword) {
    return document.body.innerText.toLowerCase().includes(keyword.toLowerCase());
  }

  // Search for a keyword and return the closest meaningful value near it
  function findNearValue(keyword) {
    const found = findTextContent([keyword]);
    return found[keyword] || '';
  }

  // --- Empty data template ---

  function emptyProperty() {
    return {
      // 1. Property Overview
      name: '',
      propertyType: '',
      starRating: '',
      guestScore: '',
      reviewCount: '',
      address: '',

      // 2. Pricing
      nightlyPrice: '',
      totalPrice: '',
      taxesAndFees: '',
      pricePerNightAfterTax: '',

      // 3. Fees & Charges
      fees: {
        resortFee: '',
        destinationFee: '',
        parkingFee: '',
        parkingType: '',
        cleaningFee: '',
        petFee: '',
        earlyCheckInFee: '',
        lateCheckOutFee: '',
      },

      // 4. Room Details
      roomType: '',
      bedType: '',
      maxOccupancy: '',
      roomSize: '',
      hasKitchen: '',
      hasBalcony: '',
      viewType: '',

      // 5. Amenities - Property
      propertyAmenities: {
        pool: '',
        hotTub: '',
        fitnessCenter: '',
        wifi: '',
        wifiFree: '',
        restaurant: '',
        bar: '',
        spa: '',
        businessCenter: '',
        laundry: '',
        golfCourse: '',
        kidsActivities: '',
      },

      // 6. Amenities - Room
      roomAmenities: {
        airConditioning: '',
        tv: '',
        coffeeMaker: '',
        refrigerator: '',
        microwave: '',
        kitchenetteStovetop: '',
        washerDryer: '',
        safe: '',
        ironIroningBoard: '',
      },

      // 7. Policies
      policies: {
        checkIn: '',
        checkOut: '',
        cancellation: '',
        paymentPolicy: '',
        petPolicy: '',
        smokingPolicy: '',
        ageRestriction: '',
        extraGuestPolicy: '',
      },

      // 8. Location
      location: {
        neighborhood: '',
        nearbyAttractions: '',
        airportDistance: '',
        walkScore: '',
      },

      // Meta
      site: '',
      url: '',
    };
  }

  // --- Detect boolean presence of amenities from a text list ---

  function detectAmenity(texts, ...keywords) {
    const joined = texts.join(' ').toLowerCase();
    for (const kw of keywords) {
      if (joined.includes(kw.toLowerCase())) return 'Yes';
    }
    return 'No';
  }

  function detectFromPage(...keywords) {
    for (const kw of keywords) {
      if (pageHas(kw)) return 'Yes';
    }
    return 'No';
  }

  // --- Site-specific extractors ---
  // All extractors use a unified text-scan approach:
  //   1. Grab document.body.innerText once (works on any SPA regardless of selectors)
  //   2. Try CSS selectors as bonus hints for structured fields
  //   3. Fall back to regex/keyword matching on the full page text

  function extractExpedia() {
    const data = emptyProperty();
    data.site = 'Expedia';
    data.url = location.href;
    const allPageText = document.body.innerText || '';

    // 1. Property Overview — try selectors, then fall back to h1/text scan
    data.name = getText('h1[data-stid="content-hotel-title"]')
      || getText('[data-stid="content-hotel-title"]')
      || getText('h1')
      || '';
    data.propertyType = getText('[data-stid="content-hotel-property-type"]')
      || (() => {
        for (const t of ['Resort', 'Hotel', 'Vacation Rental', 'Apartment', 'Villa', 'Condo', 'Inn', 'Motel']) {
          if (allPageText.includes(t)) return t;
        }
        return '';
      })();

    // Star rating: try aria-label, then text scan
    const starEl = document.querySelector('[data-stid="content-hotel-star-rating"], [aria-label*="star"]');
    data.starRating = starEl ? (starEl.getAttribute('aria-label') || starEl.textContent.trim()) : '';
    if (!data.starRating) {
      const starMatch = allPageText.match(/(\d(?:\.\d)?)\s*(?:out of \d\s*)?star/i);
      if (starMatch) data.starRating = starMatch[1] + '-star';
    }

    // Guest score: try selectors, then scan for X/10 or X.X patterns
    const reviewSelectors = [
      '[data-stid="content-hotel-reviewsummary"]',
      '[class*="review"] [class*="score"]',
      '[class*="rating"]',
    ];
    let reviewEl = '';
    for (const sel of reviewSelectors) {
      reviewEl = getText(sel);
      if (reviewEl) break;
    }
    if (reviewEl) {
      const scoreMatch = reviewEl.match(/([\d.]+)\s*\/\s*10/);
      data.guestScore = scoreMatch ? scoreMatch[1] + '/10' : reviewEl;
      const countMatch = reviewEl.match(/([\d,]+)\s*review/i);
      data.reviewCount = countMatch ? countMatch[1] : '';
    }
    if (!data.guestScore) {
      const scoreMatch = allPageText.match(/([\d.]+)\s*\/\s*10/);
      if (scoreMatch) data.guestScore = scoreMatch[1] + '/10';
      const countMatch = allPageText.match(/([\d,]+)\s*reviews?/i);
      if (countMatch) data.reviewCount = countMatch[1];
    }

    // Address
    data.address = getText('[data-stid="content-hotel-address"]') || '';
    if (!data.address) {
      const addrMatch = allPageText.match(/(\d+[^,\n]{5,50},\s*[A-Z][a-z]+[^,\n]{0,30},\s*[A-Z]{2}\s*\d{5})/);
      if (addrMatch) data.address = addrMatch[1];
    }

    // 2. Pricing — try selectors, then scan for dollar amounts near price keywords
    data.nightlyPrice = extractPrice(
      getText('[data-stid="content-hotel-lead-price"]')
      || getText('[data-test-id="price-summary-message-line"]')
      || getText('[data-stid="price-lockup-lead-price"]')
      || ''
    );
    data.totalPrice = extractPrice(
      getText('[data-stid="price-lockup-total"]')
      || getText('[data-stid="price-summary-total"]')
      || ''
    );

    // Text-scan fallback for prices
    if (!data.nightlyPrice) {
      const priceMatch = allPageText.match(/\$\s?([\d,]+(?:\.\d{2})?)\s*(?:per|\/|\s)?\s*night/i);
      if (priceMatch) data.nightlyPrice = '$' + priceMatch[1];
    }
    if (!data.totalPrice) {
      const totalMatch = allPageText.match(/total[:\s]*\$\s?([\d,]+(?:\.\d{2})?)/i)
        || allPageText.match(/\$\s?([\d,]+(?:\.\d{2})?)\s*total/i);
      if (totalMatch) data.totalPrice = '$' + totalMatch[1];
    }
    const taxText = findNearValue('taxes and fees');
    data.taxesAndFees = extractPrice(taxText) || taxText;
    if (!data.taxesAndFees) {
      const taxMatch = allPageText.match(/(?:includes?|plus)\s*\$\s?([\d,]+(?:\.\d{2})?)\s*(?:in\s*)?tax/i);
      if (taxMatch) data.taxesAndFees = '$' + taxMatch[1];
    }

    // Shared text-scan fallbacks for all remaining fields
    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    // 8. Location (Expedia-specific selectors + text scan)
    data.location.neighborhood = getText('[data-stid="content-hotel-location"]') || '';
    const attractions = getTexts('[data-stid="content-hotel-whats-around"] li').slice(0, 5);
    data.location.nearbyAttractions = attractions.join('; ') || '';
    data.location.airportDistance = findNearValue('airport') || '';
    data.location.walkScore = findNearValue('walk score') || '';

    return data;
  }

  // Booking, Airbnb, Hotels.com, VRBO all use the unified text-scan approach
  // with site-specific selector hints for name/price fields

  function extractBooking() {
    const data = emptyProperty();
    data.site = 'Booking.com';
    data.url = location.href;
    const allPageText = document.body.innerText || '';

    data.name = getText('h2#hp_hotel_name') || getText('h2.pp-header__title') || getText('[data-testid="title"]') || getText('h1');
    data.address = getText('[data-node_tt_id="location_score_tooltip"]') || getText('.hp_address_subtitle');
    data.nightlyPrice = extractPrice(getText('[data-testid="price-and-discounted-price"]') || getText('.prco-valign-middle-helper'));
    data.totalPrice = extractPrice(getText('[data-testid="total-price"]') || '');
    data.guestScore = getText('[data-testid="review-score-component"]') || getText('.d10a6220b4');

    // Fall through to text scan for everything else
    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    return data;
  }

  function extractAirbnb() {
    const data = emptyProperty();
    data.site = 'Airbnb';
    data.url = location.href;
    data.propertyType = 'Vacation Rental';
    const allPageText = document.body.innerText || '';

    data.name = getText('h1') || getText('[data-section-id="TITLE_DEFAULT"] h1');
    data.guestScore = getText('[data-testid="pdp-reviews-highlight-banner-host-rating"] span') || getText('span._17p6nbba');
    data.address = getText('[data-section-id="LOCATION_DEFAULT"] button') || '';
    data.nightlyPrice = extractPrice(getText('[data-testid="book-it-default"] span._tyxjp1') || getText('span._1y74zjx'));
    data.totalPrice = extractPrice(getText('span._1k4xcdh') || getText('[aria-label*="Total"]') || '');

    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    return data;
  }

  function extractHotels() {
    const data = emptyProperty();
    data.site = 'Hotels.com';
    data.url = location.href;
    const allPageText = document.body.innerText || '';

    data.name = getText('h1[data-stid="content-hotel-title"]') || getText('h1');
    data.guestScore = getText('[data-stid="content-hotel-reviewsummary"] span') || '';
    data.address = getText('[data-stid="content-hotel-address"]') || '';
    data.nightlyPrice = extractPrice(getText('[data-stid="content-hotel-lead-price"]') || '');
    data.totalPrice = extractPrice(getText('[data-stid="price-lockup-total"]') || '');

    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    return data;
  }

  function extractVrbo() {
    const data = emptyProperty();
    data.site = 'VRBO';
    data.url = location.href;
    data.propertyType = 'Vacation Rental';
    const allPageText = document.body.innerText || '';

    data.name = getText('h1') || getText('[data-stid="content-hotel-title"]');
    data.guestScore = getText('[data-stid="content-hotel-reviewsummary"] span') || '';
    data.address = getText('[data-stid="content-hotel-address"]') || '';
    data.nightlyPrice = extractPrice(getText('[data-stid="content-hotel-lead-price"]') || '');
    data.totalPrice = extractPrice(getText('[data-stid="price-lockup-total"]') || '');

    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    return data;
  }

  function extractGeneric() {
    const data = emptyProperty();
    data.site = location.hostname;
    data.url = location.href;
    data.name = getText('h1') || document.title;
    const allPageText = document.body.innerText || '';

    fillOverviewFromText(data, allPageText);
    fillPricingFromText(data, allPageText);
    fillFeesFromText(data, allPageText);
    fillRoomDetailsFromText(data, allPageText);
    fillAmenitiesFromText(data, allPageText);
    fillPoliciesFromText(data, allPageText);

    return data;
  }

  // --- Shared helpers to fill structured fields from page text ---
  // These all only fill fields that are still empty, so selector-based
  // values from site-specific extractors take priority.

  function fillOverviewFromText(data, text) {
    if (!data.name) {
      data.name = getText('h1') || document.title || 'Unknown Property';
    }
    if (!data.propertyType) {
      for (const t of ['Resort', 'Hotel', 'Vacation Rental', 'Apartment', 'Villa', 'Condo', 'Inn', 'Motel']) {
        if (text.includes(t)) { data.propertyType = t; break; }
      }
    }
    if (!data.starRating) {
      const starMatch = text.match(/(\d(?:\.\d)?)\s*(?:out of \d\s*)?star/i);
      if (starMatch) data.starRating = starMatch[1] + '-star';
    }
    if (!data.guestScore) {
      const scoreMatch = text.match(/([\d.]+)\s*\/\s*10/);
      if (scoreMatch) data.guestScore = scoreMatch[1] + '/10';
    }
    if (!data.reviewCount) {
      const countMatch = text.match(/([\d,]+)\s*reviews?/i);
      if (countMatch) data.reviewCount = countMatch[1];
    }
    if (!data.address) {
      const addrMatch = text.match(/(\d+[^,\n]{5,50},\s*[A-Z][a-z]+[^,\n]{0,30},\s*[A-Z]{2}\s*\d{5})/);
      if (addrMatch) data.address = addrMatch[1];
    }
  }

  function fillPricingFromText(data, text) {
    if (!data.nightlyPrice) {
      const m = text.match(/\$\s?([\d,]+(?:\.\d{2})?)\s*(?:per|\/|\s)?\s*night/i);
      if (m) data.nightlyPrice = '$' + m[1];
    }
    if (!data.totalPrice) {
      const m = text.match(/total[:\s]*\$\s?([\d,]+(?:\.\d{2})?)/i)
        || text.match(/\$\s?([\d,]+(?:\.\d{2})?)\s*total/i);
      if (m) data.totalPrice = '$' + m[1];
    }
    if (!data.taxesAndFees) {
      const m = text.match(/(?:includes?|plus)\s*\$\s?([\d,]+(?:\.\d{2})?)\s*(?:in\s*)?tax/i);
      if (m) data.taxesAndFees = '$' + m[1];
      else {
        const val = findNearValue('taxes and fees');
        if (val) data.taxesAndFees = extractPrice(val) || val;
      }
    }
  }

  function fillFeesFromText(data, text) {
    const foundFees = findTextContent([
      'resort fee', 'destination fee', 'parking', 'cleaning fee', 'pet fee',
      'early check-in', 'late check-out', 'self parking', 'valet parking',
      'service fee', 'city tax', 'tourism fee', 'damage deposit',
    ]);

    if (!data.fees.resortFee || data.fees.resortFee === '') {
      data.fees.resortFee = extractPrice(foundFees['resort fee']) || (pageHas('resort fee') ? findNearValue('resort fee') : 'Not charged');
    }
    if (!data.fees.destinationFee || data.fees.destinationFee === '') {
      data.fees.destinationFee = extractPrice(foundFees['destination fee']) || (pageHas('destination fee') ? findNearValue('destination fee') : 'Not charged');
    }
    if (!data.fees.cleaningFee || data.fees.cleaningFee === '') {
      data.fees.cleaningFee = extractPrice(foundFees['cleaning fee']) || (pageHas('cleaning fee') ? findNearValue('cleaning fee') : 'Not charged');
    }
    if (!data.fees.petFee || data.fees.petFee === '') {
      data.fees.petFee = extractPrice(foundFees['pet fee']) || (pageHas('pet fee') ? findNearValue('pet fee') : 'N/A');
    }
    if (!data.fees.earlyCheckInFee || data.fees.earlyCheckInFee === '') {
      data.fees.earlyCheckInFee = foundFees['early check-in'] || 'N/A';
    }
    if (!data.fees.lateCheckOutFee || data.fees.lateCheckOutFee === '') {
      data.fees.lateCheckOutFee = foundFees['late check-out'] || 'N/A';
    }

    // Parking
    if (!data.fees.parkingFee || data.fees.parkingFee === '') {
      if (foundFees['valet parking']) {
        data.fees.parkingFee = extractPrice(foundFees['valet parking']);
        data.fees.parkingType = 'Valet';
      } else if (foundFees['self parking']) {
        data.fees.parkingFee = extractPrice(foundFees['self parking']);
        data.fees.parkingType = 'Self-park';
      } else if (foundFees['parking']) {
        data.fees.parkingFee = extractPrice(foundFees['parking']);
        data.fees.parkingType = pageHas('valet') ? 'Valet' : pageHas('self') ? 'Self-park' : '';
      } else {
        data.fees.parkingFee = pageHas('free parking') ? 'Free' : 'N/A';
        data.fees.parkingType = '';
      }
    }
  }

  function fillAmenitiesFromText(data, text) {
    const t = text.toLowerCase();
    const has = (...kws) => kws.some(k => t.includes(k)) ? 'Yes' : 'No';

    data.propertyAmenities.pool = has('pool', 'swimming');
    data.propertyAmenities.hotTub = has('hot tub', 'jacuzzi', 'spa tub', 'whirlpool');
    data.propertyAmenities.fitnessCenter = has('fitness', 'gym', 'exercise');
    data.propertyAmenities.wifi = has('wifi', 'wi-fi', 'internet', 'wireless');
    data.propertyAmenities.wifiFree = has('free wifi', 'free wi-fi', 'complimentary wifi', 'complimentary wi-fi');
    data.propertyAmenities.restaurant = has('restaurant', 'on-site dining');
    data.propertyAmenities.bar = has(' bar ', 'lounge', 'cocktail');
    data.propertyAmenities.spa = has(' spa', 'massage');
    data.propertyAmenities.businessCenter = has('business center', 'business centre');
    data.propertyAmenities.laundry = has('laundry', 'coin laundry');
    data.propertyAmenities.golfCourse = has('golf');
    data.propertyAmenities.kidsActivities = has('kids', 'children', 'playground', 'game room', 'kids club');

    data.roomAmenities.airConditioning = has('air condition', 'a/c', 'climate control');
    data.roomAmenities.tv = has(' tv', 'television', 'flat-screen', 'flat screen');
    data.roomAmenities.coffeeMaker = has('coffee maker', 'coffeemaker', 'keurig', 'nespresso');
    data.roomAmenities.refrigerator = has('refrigerator', 'fridge', 'mini-fridge', 'minibar');
    data.roomAmenities.microwave = has('microwave');
    data.roomAmenities.kitchenetteStovetop = has('kitchenette', 'stovetop', 'stove', 'cooktop', 'burner');
    data.roomAmenities.washerDryer = has('washer', 'dryer', 'washing machine', 'in-unit laundry');
    data.roomAmenities.safe = has('safe', 'in-room safe');
    data.roomAmenities.ironIroningBoard = has('iron', 'ironing board');
  }

  function fillRoomDetailsFromText(data, text) {
    if (!data.bedType) {
      const bedMatch = text.match(/([\d]+\s*(?:king|queen|double|twin|full)\s*bed[s]?)/i);
      data.bedType = bedMatch ? bedMatch[1] : '';
    }
    if (!data.maxOccupancy) {
      const occMatch = text.match(/sleeps?\s*(\d+)/i) || text.match(/max\s*(\d+)\s*(?:guest|person|occupan)/i);
      data.maxOccupancy = occMatch ? occMatch[1] : '';
    }
    if (!data.roomSize) {
      const sizeMatch = text.match(/(\d[\d,]*)\s*sq\s*ft/i);
      data.roomSize = sizeMatch ? sizeMatch[1] + ' sq ft' : '';
    }
    if (!data.hasKitchen) {
      const tl = text.toLowerCase();
      data.hasKitchen = tl.includes('full kitchen') ? 'Full kitchen' : (tl.includes('kitchen') ? 'Kitchenette' : 'No');
    }
    if (!data.hasBalcony) {
      data.hasBalcony = /balcony|patio|terrace/i.test(text) ? 'Yes' : 'No';
    }
    if (!data.viewType) {
      for (const v of ['ocean view', 'mountain view', 'pool view', 'city view', 'garden view', 'lake view', 'resort view']) {
        if (text.toLowerCase().includes(v)) { data.viewType = v.charAt(0).toUpperCase() + v.slice(1); break; }
      }
    }
  }

  function fillPoliciesFromText(data, text) {
    if (!data.policies.checkIn) {
      const m = text.match(/check.?in[:\s]*(\d{1,2}[:\d]*\s*[APap][Mm])/i);
      data.policies.checkIn = m ? m[1] : '';
    }
    if (!data.policies.checkOut) {
      const m = text.match(/check.?out[:\s]*(\d{1,2}[:\d]*\s*[APap][Mm])/i);
      data.policies.checkOut = m ? m[1] : '';
    }
    if (!data.policies.cancellation) {
      const tl = text.toLowerCase();
      if (tl.includes('free cancellation')) data.policies.cancellation = 'Free cancellation available';
      else if (tl.includes('non-refundable')) data.policies.cancellation = 'Non-refundable';
    }
    if (!data.policies.paymentPolicy) {
      const tl = text.toLowerCase();
      if (tl.includes('pay later')) data.policies.paymentPolicy = 'Pay later available';
      else if (tl.includes('pay now')) data.policies.paymentPolicy = 'Pay now';
    }
    if (!data.policies.petPolicy) {
      const tl = text.toLowerCase();
      if (tl.includes('pets allowed') || tl.includes('pet-friendly') || tl.includes('pet friendly')) data.policies.petPolicy = 'Pets allowed';
      else if (tl.includes('no pets')) data.policies.petPolicy = 'No pets';
    }
    if (!data.policies.smokingPolicy) {
      const tl = text.toLowerCase();
      if (tl.includes('no smoking') || tl.includes('non-smoking')) data.policies.smokingPolicy = 'Non-smoking';
      else if (tl.includes('smoking allowed')) data.policies.smokingPolicy = 'Smoking allowed';
    }
    if (!data.policies.ageRestriction) {
      const m = text.match(/minimum\s*(?:check.?in\s*)?age[:\s]*(\d+)/i);
      data.policies.ageRestriction = m ? m[1] + '+' : '';
    }
  }

  // --- Main extraction entry point ---

  window.__travelComparator_extractProperty = function () {
    const site = detectSite();
    let data;
    switch (site) {
      case 'booking': data = extractBooking(); break;
      case 'airbnb': data = extractAirbnb(); break;
      case 'expedia': data = extractExpedia(); break;
      case 'hotels': data = extractHotels(); break;
      case 'vrbo': data = extractVrbo(); break;
      default: data = extractGeneric();
    }

    if (!data.name || data.name.length < 2) {
      data.name = document.title || 'Unknown Property';
    }

    return data;
  };
})();
