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

  const areas = [
    ['Anacostia', 'Go-go, river history and neighborhood art.', /anacostia/i],
    ['U Street & Shaw', 'Historic music rooms and local gathering places.', /u street|shaw/i],
    ['Georgetown', 'Potomac history and waterfront places.', /georgetown/i],
    ['Columbia Heights', 'Neighborhood gathering places and local history.', /columbia heights/i],
    ['H Street NE', 'Music, food and neighborhood venues.', /h street/i],
    ['Brookland', 'Neighborhood parks and cultural spaces.', /brookland/i],
    ['Petworth', 'Kennedy Street shops and nearby music spots.', /petworth|kennedy street/i],
    ['Capitol Hill', 'Markets and the stories behind the Capitol.', /capitol hill|eastern market/i],
    ['Navy Yard', 'Riverfront parks, music and sports.', /navy yard/i],
    ['Deanwood', 'Neighborhood history and music.', /deanwood/i],
    ['Congress Heights', 'Community spaces and local sports.', /congress heights/i],
    ['Downtown', 'Hotels, arts and gathering places around the city center.', /downtown|penn quarter/i],
    ['NoMa', 'Markets, parks and the Home Rule festival’s fall venue.', /\bnoma\b|alethia tanner|union market/i],
    ['Walter Reed', 'The historic campus and the Home Rule Music Festival.', /walter reed/i],
    ['Maryland', 'Maryland history, waterfront spots and venues.', /maryland|\bmd\b|national harbor/i],
    ['Virginia', 'Potomac history, parks and Virginia venues.', /virginia|\bva\b|alexandria|arlington/i]
  ];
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

  function initialize() {
    showWebsiteReferrals();
    const places = window.__placesList || [];
    const byId = new Map(places.map(place => [place.id, place]));
    const directory = document.getElementById('explore-areas');
    const result = document.getElementById('explore-result');
    for (const [name, summary, matches] of areas) {
      const entries = places.filter(place => matches.test(place.name + ' ' + place.where));
      if (!entries.length) continue;
      const button = element('button', name, 'explore-row');
      button.type = 'button';
      button.setAttribute('aria-controls', 'explore-result');
      button.append(element('small', summary + ' · ' + entries.length + ' places and stories'));
      button.addEventListener('click', () => {
        result.hidden = false;
        const heading = element('h3', name);
        heading.tabIndex = -1;
        result.replaceChildren(heading, ...entries.map(place => placeRow(place, 'all')));
        heading.focus({preventScroll: true});
        result.scrollIntoView({block: 'start'});
      });
      directory.append(button);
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
