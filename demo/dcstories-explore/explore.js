(() => {
  const badge = 'Home Rule Preferred';
  const roster = new Set(window.homeRulePreferred || []);
  const partners = {
    'NoMa BID': ['', 'https://nomabid.org/neighborhood-guide/', 'Browse the neighborhood guide, local businesses and public spaces.', 'noma-bid'],
    'The Parks at Walter Reed': ['', 'https://theparksdc.com/', 'Home of the June 19, 2027 Home Rule Music Festival.', 'festival-grounds'],
    'Events DC': ['', 'https://eventsdc.com/', 'Explore venues and events across the District.', 'events-dc']
  };
  const websites = {
    'eaton-dc': 'https://www.eatonworkshop.com/en-us/dc-washington-dc/',
    'noma-bid': 'https://nomabid.org/',
    'events-dc': 'https://eventsdc.com/',
    'festival-grounds': 'https://theparksdc.com/',
    'dcity-smokehouse': 'https://www.dcitysmokehouse.com/contact',
    hrrecords: 'https://www.hrmfdc.org/shop',
    gogomuseum: 'https://www.gogomuseumcafe.com/',
    howard: 'https://howard.edu/',
    bens: 'https://www.benschilibowl.com/locations',
    dacha: 'https://www.dachabeergarden.com/shaw/',
    som: 'https://somrecordsdc.com/',
    smash: 'https://www.smashrecords.com/',
    byrdland: 'https://byrdlandrecords.com/'
  };
  const websiteEventPrefix = 'click · Website referral: ';
  const matchingPlaces = {
    hrrecords: 'Home Rule Records',
    gogomuseum: 'Go-Go Museum & Café',
    'festival-grounds': 'The Parks at Walter Reed'
  };
  window.applyPreferredRoster = places => {
    for (const place of places) {
      const name = matchingPlaces[place.id] || place.name;
      if (!roster.has(name)) continue;
      place.preferredName = name;
      place.assignedTier = badge;
      place.sponsorStory = place.sponsorStory || 'Home Rule Music Festival sponsor or participating partner.';
    }
  };

  // DC neighborhoods. Patterns use whole words, and an address on
  // "Anacostia Avenue" is not the Anacostia neighborhood (issue #10, bug 1).
  const dcAreas = [
    ['Anacostia', 'Go-go, river history and neighborhood art.', /anacostia(?! avenue)/i],
    ['U Street & Shaw', 'Historic music rooms and local gathering places.', /\bu street\b|\bshaw\b/i],
    ['Georgetown', 'Potomac history and waterfront places.', /georgetown/i],
    ['Columbia Heights', 'Neighborhood gathering places and local history.', /columbia heights/i],
    ['H Street NE', 'Music, food and neighborhood venues.', /\bH Street\b/],
    ['Brookland', 'Neighborhood parks and cultural spaces.', /brookland/i],
    ['Petworth', 'Kennedy Street shops and nearby music spots.', /petworth|kennedy street/i],
    ['Capitol Hill', 'Markets and the stories behind the Capitol.', /capitol hill|eastern market/i],
    ['Navy Yard', 'Riverfront parks, music and sports.', /navy yard/i],
    ['Deanwood', 'Neighborhood history and music.', /deanwood/i],
    ['Congress Heights', 'Community spaces and local sports.', /congress heights/i],
    ['Downtown', 'Hotels, arts and gathering places around the city center.', /downtown|penn quarter/i],
    ['NoMa', 'Markets, parks and the Home Rule festival’s fall venue.', /\bnoma\b|alethia tanner|union market/i],
    ['Walter Reed', 'The historic campus and the Home Rule Music Festival.', /walter reed/i]
  ];
  // Maryland and Virginia places are grouped by the city in their address,
  // then into the county or city it sits in.
  const regions = {
    MD: {
      'Montgomery County': ['Wheaton', 'Silver Spring', 'Kensington', 'Gaithersburg', 'North Bethesda', 'Bethesda', 'Rockville', 'Takoma Park'],
      "Prince George's County": ['Fort Washington', 'National Harbor', 'Oxon Hill', 'Landover', 'College Park', 'Bowie', 'Upper Marlboro', 'Hyattsville', 'Largo']
    },
    VA: {
      'Alexandria': ['Alexandria', 'Old Town Alexandria'],
      'Fairfax County': ['Springfield', 'Vienna', 'Centreville', 'Chantilly', 'Fairfax', 'Mount Vernon', 'McLean', 'Reston']
    }
  };
  const stateNames = {DC: 'Washington, DC', MD: 'Maryland', VA: 'Virginia'};
  // Only photos already in the repo that show that area.
  const areaPhotos = {
    'walter-reed': '/dcstories/assets/walter-reed-magnolias.svg',
    noma: '/dcstories/assets/tanner-park-aerial.svg',
    petworth: '/dcstories/assets/hr-records-storefront.svg'
  };
  window.__placePhotos = {
    hrrecords: '/dcstories/assets/hr-records-storefront.svg',
    'festival-grounds': '/dcstories/assets/festival-couple-walter-reed-2025.svg'
  };
  const slug = text => text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  window.__exploreSlug = slug;
  const catLabels = {music: 'music', venues: 'venues', history: 'history', trails: 'trails', universities: 'universities', events: 'events', sponsors: 'sponsors'};

  // Where a place is: DC, or a Maryland or Virginia city taken from a
  // ", Maryland" / ", MD" / ", Virginia" / ", VA" part of its address.
  // "Maryland Avenue SW" or "the Virginia shore" stay in DC.
  window.__placeState = place => {
    for (const part of (place.where || '').split(/·|—|\(/)) {
      const match = part.match(/,\s*(Maryland|MD|Virginia|VA)\b/);
      if (!match) continue;
      const state = /^M/.test(match[1]) ? 'MD' : 'VA';
      const city = part.slice(0, match.index).split(',').pop().trim();
      return {state, city};
    }
    return {state: 'DC', city: ''};
  };

  function regionOf(state, city) {
    for (const [region, cities] of Object.entries(regions[state] || {})) {
      if (cities.includes(city)) return region;
    }
    return city || stateNames[state];
  }

  function describe(entries) {
    const kinds = new Set();
    for (const place of entries) {
      for (const token of (place.cat || '').split(/\s+/)) if (catLabels[token]) kinds.add(catLabels[token]);
    }
    const list = Array.from(kinds).slice(0, 3);
    if (!list.length) return 'Places and stories.';
    const text = list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0];
    return text.charAt(0).toUpperCase() + text.slice(1) + '.';
  }

  function buildAreas(places) {
    const result = [];
    const dcPlaces = places.filter(place => window.__placeState(place).state === 'DC');
    for (const [name, summary, matches] of dcAreas) {
      const entries = dcPlaces.filter(place => matches.test(place.name + ' ' + place.where));
      if (entries.length) result.push({slug: slug(name), name, summary, state: 'DC', entries});
    }
    for (const state of ['MD', 'VA']) {
      const groups = new Map();
      for (const place of places) {
        const where = window.__placeState(place);
        if (where.state !== state) continue;
        const region = regionOf(state, where.city);
        if (!groups.has(region)) groups.set(region, []);
        groups.get(region).push(place);
      }
      const ordered = Array.from(groups).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
      for (const [name, entries] of ordered) {
        result.push({slug: slug(name + ' ' + state), name, summary: describe(entries), state, entries});
      }
    }
    for (const area of result) area.photo = areaPhotos[area.slug] || '';
    return result;
  }
  const community = ['bens', 'dacha', 'som', 'smash', 'byrdland', 'unionmarket', 'easyday'];
  const category = place => {
    if (place.id === 'eaton-dc') return 'Stays';
    if (place.id === 'noma-bid') return 'Services';
    if (place.id === 'dcity-smokehouse') return 'Food & Drink';
    if (place.id === 'bens' || place.id === 'dacha') return 'Food & Drink';
    if (place.id === 'unionmarket') return 'Shops & Markets';
    if (place.id === 'easyday') return 'Services';
    return place.cat.includes('music') || place.id === 'festival-grounds' ? 'Music' : 'Arts & Culture';
  };

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function websiteLink(name, url, label = 'Visit website') {
    const link = element('a', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', 'Website referral: ' + name);
    return link;
  }

  window.exploreWebsiteLink = place => {
    const url = websites[place.id];
    return url ? websiteLink(place.preferredName || place.name, url) : null;
  };

  function showWebsiteReferrals() {
    const eventList = document.getElementById('aud-events');
    if (!eventList || !window.__hrAnalytics) return;
    const section = element('section');
    const totals = element('div');
    totals.id = 'aud-website-referrals';
    section.append(element('h4', 'Business website clicks'), totals);
    eventList.before(section);
    function render() {
      const counts = new Map();
      for (const event of window.__hrAnalytics.state.events) {
        if (event.type !== 'click' || !event.label.startsWith(websiteEventPrefix)) continue;
        const name = event.label.slice(websiteEventPrefix.length);
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      totals.replaceChildren();
      if (!counts.size) {
        totals.append(element('p', 'No referrals recorded in this visit.'));
        return;
      }
      const list = element('ul');
      for (const [name, count] of Array.from(counts).sort((a, b) => b[1] - a[1])) {
        list.append(element('li', name + ' — ' + count));
      }
      totals.append(list);
    }
    new MutationObserver(render).observe(eventList, {childList: true, subtree: true});
    render();
  }

  function openPlace(place, mapLayer) {
    window.__showPanel('map', true);
    window.__selectPlaceById(place.id);
    const hasPin = window.issue10MapFocus?.(place.id, mapLayer);
    document.getElementById(hasPin ? 'realmap' : 'story').scrollIntoView({block: 'start'});
  }

  function placeRow(place, mapLayer) {
    const button = element('button', place.name, 'explore-row');
    button.type = 'button';
    const activities = ['Story'];
    if (place.games?.length) activities.push('Games');
    if (place.eventLine) activities.push('Events');
    button.append(element('small', [place.where, activities.join(' · ')].join(' — ')));
    if (place.assignedTier === badge) button.append(element('span', badge, 'explore-badge'));
    button.addEventListener('click', () => openPlace(place, mapLayer));
    return button;
  }

  function areaCard(area) {
    const card = element('button', null, 'explore-card');
    card.type = 'button';
    card.dataset.area = area.slug;
    const media = element('span', null, 'explore-card-media state-' + area.state.toLowerCase());
    if (area.photo) {
      const image = element('img');
      image.src = area.photo;
      image.alt = '';
      image.loading = 'lazy';
      media.append(image);
    } else {
      media.append(element('span', area.name.charAt(0), 'explore-card-letter'));
    }
    media.append(element('span', '→', 'explore-card-arrow'));
    const text = element('span', null, 'explore-card-text');
    text.append(element('strong', area.name), element('span', area.summary), element('small', area.entries.length + (area.entries.length === 1 ? ' place and story' : ' places and stories')));
    card.append(media, text);
    card.addEventListener('click', () => window.fsOpen ? window.fsOpen('area', area.slug) : null);
    return card;
  }

  window.__exploreOpenPlace = openPlace;

  function initialize() {
    showWebsiteReferrals();
    const places = window.__placesList || [];
    const byId = new Map(places.map(place => [place.id, place]));
    const directory = document.getElementById('explore-areas');
    const areas = buildAreas(places);
    window.__exploreAreas = areas;
    for (const state of ['DC', 'MD', 'VA']) {
      const inState = areas.filter(area => area.state === state);
      if (!inState.length) continue;
      directory.append(element('h3', stateNames[state], 'explore-state'));
      const list = element('div', null, 'explore-cards');
      for (const area of inState) list.append(areaCard(area));
      directory.append(list);
    }

    const sponsors = document.getElementById('explore-preferred');
    const placed = new Map(places.filter(place => place.preferredName).map(place => [place.preferredName, place]));
    const groups = new Map();
    for (const name of Array.from(roster).sort((a, b) => a.localeCompare(b))) {
      const place = placed.get(name);
      const group = place ? category(place) : 'Festival sponsors and vendors';
      if (!groups.has(group)) groups.set(group, []);
      if (place) {
        groups.get(group).push(placeRow(place, 'preferred'));
        continue;
      }
      const row = element('div', name, 'explore-row');
      row.append(element('span', badge, 'explore-badge'));
      if (partners[name]) {
        const link = websiteLink(name, partners[name][1], 'Official website');
        row.append(link);
      }
      groups.get(group).push(row);
    }
    for (const [name, rows] of groups) sponsors.append(element('h4', name), ...rows);

    const neighbors = document.getElementById('explore-neighbors');
    for (const group of ['Food & Drink', 'Music', 'Shops & Markets', 'Services']) {
      const entries = community.map(id => byId.get(id)).filter(place => place && category(place) === group);
      if (entries.length) neighbors.append(element('h4', group), ...entries.map(place => placeRow(place, 'community')));
    }

    const cards = document.getElementById('explore-partners');
    for (const [name, [image, url, description, id]] of Object.entries(partners)) {
      const card = element('article', null, 'explore-partner');
      const link = websiteLink(name, url, name);
      card.append(link, element('p', description));
      if (id && byId.has(id)) card.append(placeRow(byId.get(id), 'preferred'));
      cards.append(card);
    }
  }
  document.addEventListener('DOMContentLoaded', initialize);
})();
