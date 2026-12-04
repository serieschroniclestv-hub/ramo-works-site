// Full-screen Explore layer for the DC Stories demo (issue #10 redo).
// - The top right Menu button opens a full-screen EXPLORE menu with
//   sections that open in place.
// - Neighborhoods, Things to Do and the Home Rule Card open as their own
//   full-screen pages, with a Back button and the browser's back gesture.
// Everything listed comes from the site's own data (places, events,
// sponsor roster). Nothing here sends data anywhere.
(() => {
  const thingsToDo = [
    ['music', 'Music', 'Record shops and the places behind the DMV’s music.'],
    ['venues', 'Venues', 'Halls, clubs and rooms with something on.'],
    ['history', 'History', 'The stories behind the places.'],
    ['trails', 'Trails', 'The Go-Go Trail and other stops to walk.'],
    ['universities', 'Universities', 'Campuses and their stories.'],
    ['events', 'Seasonal events', 'Places with something happening this season.'],
    ['preferred', 'Home Rule Preferred', 'Home Rule sponsors and partners, with the gold badge.']
  ];
  const stateNames = {DC: 'Washington, DC', MD: 'Maryland', VA: 'Virginia'};
  const social = [
    ['https://www.instagram.com/hrmusicandfilm/', 'IG', 'Instagram, @hrmusicandfilm'],
    ['https://www.instagram.com/hrmusicfest/', 'IG', 'Instagram, @hrmusicfest'],
    ['https://www.facebook.com/homerulerecords', 'f', 'Facebook, Home Rule Records'],
    ['https://www.tiktok.com/@homerulefestival', 'TT', 'TikTok, @homerulefestival']
  ];

  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (text, className) => {
    const node = el('button', text, className);
    node.type = 'button';
    return node;
  };
  const places = () => window.__placesList || [];
  const areas = () => window.__exploreAreas || [];
  const plural = (count, one, many) => count + ' ' + (count === 1 ? one : many);

  function thingEntries(key) {
    if (key === 'preferred') return places().filter(place => place.assignedTier === 'Home Rule Preferred');
    const pattern = new RegExp('\\b' + key + '\\b');
    return places().filter(place => pattern.test(place.cat || ''));
  }

  function eventsFor(entries) {
    const ids = new Set(entries.map(place => place.id));
    return (window.__dmvEvents || []).filter(event => ids.has(event.placeId));
  }

  /* ---------- page layer ---------- */
  const page = el('div', null, 'fs-page');
  page.id = 'fs-page';
  page.hidden = true;
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  const pageBar = el('div', null, 'fs-bar');
  const back = button('← Back', 'fs-back');
  const barTitle = el('span', '', 'fs-bar-title');
  const pageMenu = button('☰ Menu', 'fs-menu-btn');
  pageBar.append(back, barTitle, pageMenu);
  const pageBody = el('div', null, 'fs-body');
  page.append(pageBar, pageBody);

  let pushed = false;
  let cardHome = null;

  function lock(on) {
    document.documentElement.classList.toggle('fs-lock', on);
  }

  function returnCardForm() {
    const form = document.getElementById('card-signup');
    if (form && cardHome && form.parentNode !== cardHome.parentNode) cardHome.after(form);
  }

  function closePage(after) {
    if (page.hidden) {
      if (after) after();
      return;
    }
    returnCardForm();
    page.hidden = true;
    pageBody.replaceChildren();
    lock(!menu.hidden);
    if (pushed) {
      pushed = false;
      history.back();
    }
    if (after) after();
  }

  function hero(title, line, photo, tone) {
    const head = el('header', null, 'fs-hero ' + (tone || ''));
    if (photo) {
      const image = el('img');
      image.src = photo;
      image.alt = '';
      head.append(image);
      head.classList.add('has-photo');
    }
    const words = el('div', null, 'fs-hero-words');
    const h1 = el('h1', title);
    h1.tabIndex = -1;
    words.append(h1, el('p', line));
    head.append(words);
    return head;
  }

  function stats(items) {
    const shown = items.filter(([count]) => count > 0);
    if (!shown.length) return null;
    const row = el('div', null, 'fs-stats');
    for (const [count, label] of shown) {
      const cell = el('div', null, 'fs-stat');
      cell.append(el('b', String(count)), el('span', label));
      row.append(cell);
    }
    return row;
  }

  function placeCard(place) {
    const card = button('', 'fs-item');
    const media = el('span', null, 'fs-item-media');
    const photo = window.__placePhotos?.[place.id];
    if (photo) {
      const image = el('img');
      image.src = photo;
      image.alt = '';
      image.loading = 'lazy';
      media.append(image);
    } else {
      media.append(el('span', (place.mark || place.name.charAt(0)).slice(0, 2)));
    }
    const text = el('span', null, 'fs-item-text');
    const kind = (place.cat || '').split(/\s+/).find(token => token && token !== 'places') || 'place';
    text.append(el('small', kind.toUpperCase()), el('strong', place.name), el('span', place.where || ''));
    if (place.assignedTier === 'Home Rule Preferred') text.append(el('em', 'Home Rule Preferred', 'fs-badge'));
    card.append(media, text);
    card.addEventListener('click', () => closePage(() => window.__exploreOpenPlace?.(place, place.assignedTier ? 'preferred' : 'all')));
    return card;
  }

  function eventCard(event) {
    const card = button('', 'fs-item fs-event');
    const media = el('span', null, 'fs-item-media fs-date');
    if (event.img) {
      const image = el('img');
      image.src = event.img;
      image.alt = '';
      image.loading = 'lazy';
      media.append(image);
    } else {
      const month = (event.date.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/) || ['', 'NOW'])[1];
      media.append(el('span', month.toUpperCase()));
    }
    const text = el('span', null, 'fs-item-text');
    text.append(el('small', event.date.toUpperCase()), el('strong', event.name), el('span', event.place));
    card.append(media, text);
    card.addEventListener('click', () => {
      const place = places().find(item => item.id === event.placeId);
      closePage(() => place ? window.__exploreOpenPlace?.(place, 'all') : document.querySelector('a[href="#dmv-events"]')?.click());
    });
    return card;
  }

  function section(title, children) {
    const box = el('section', null, 'fs-section');
    box.append(el('h2', title), ...children);
    return box;
  }

  function mapButton(entries) {
    if (!entries.length) return null;
    const go = button('See it on the map', 'fs-cta');
    go.addEventListener('click', () => closePage(() => window.__exploreOpenPlace?.(entries[0], 'all')));
    return go;
  }

  function renderArea(area) {
    const events = eventsFor(area.entries);
    const preferred = area.entries.filter(place => place.assignedTier === 'Home Rule Preferred').length;
    const parts = [
      hero(area.name, area.summary, area.photo, 'tone-' + area.state.toLowerCase()),
      stats([[area.entries.length, 'places and stories'], [events.length, 'events this season'], [preferred, 'Home Rule Preferred']]),
      section('Places and stories', area.entries.map(placeCard)),
      events.length ? section('Events', events.map(eventCard)) : null,
      mapButton(area.entries),
      more(area)
    ];
    return {title: area.name, parts};
  }

  function renderThing(key) {
    const item = thingsToDo.find(([id]) => id === key);
    if (!item) return null;
    const entries = thingEntries(key);
    const parts = [hero(item[1], item[2], '', 'tone-green'), stats([[entries.length, 'places and stories']])];
    for (const state of ['DC', 'MD', 'VA']) {
      const inState = entries.filter(place => window.__placeState(place).state === state);
      if (inState.length) parts.push(section(stateNames[state], inState.map(placeCard)));
    }
    parts.push(mapButton(entries));
    return {title: item[1], parts};
  }

  function renderCard() {
    const parts = [hero('The Home Rule Card', 'One free card. Show it at participating places for their deal, and your game points ride on it.', '', 'tone-blue')];
    const who = section('Who it’s for', [el('p', 'Anyone. It’s free, there’s no app to download and no password to remember.')]);
    const steps = el('ol', null, 'fs-steps');
    for (const [title, text] of [
      ['Register', 'Your name, and a phone or an email. It takes under a minute.'],
      ['Get it by text and email', 'Your card and its QR code arrive by text and email. Save it to your phone.'],
      ['Show it', 'Show your phone at a participating place to get that place’s deal. Each place sets its own deal.']
    ]) {
      const step = el('li');
      step.append(el('strong', title), el('span', text));
      steps.append(step);
    }
    const register = section('Register', []);
    register.id = 'fs-card-register';
    const form = document.getElementById('card-signup');
    if (form) {
      if (!cardHome) {
        cardHome = document.createComment('card-signup home');
        form.before(cardHome);
      }
      register.append(form);
    }
    const welcome = section('Already carry a neighborhood card?', [el('p', 'It’s welcome here too, at every participating place.')]);
    parts.push(who, section('How it works', [steps]), register, welcome);
    return {title: 'Home Rule Card', parts};
  }

  function more(area) {
    const others = areas().filter(item => item.state === area.state && item.slug !== area.slug).slice(0, 6);
    if (!others.length) return null;
    return section('More in ' + stateNames[area.state], others.map(item => {
      const go = button(item.name, 'fs-chip');
      go.addEventListener('click', () => open('area', item.slug, false));
      return go;
    }));
  }

  function open(kind, key, push = true) {
    let view = null;
    if (kind === 'area') {
      const area = areas().find(item => item.slug === key);
      if (area) view = renderArea(area);
    } else if (kind === 'things') {
      view = renderThing(key);
    } else if (kind === 'card') {
      view = renderCard();
    }
    if (!view) return false;
    returnCardForm();
    closeMenu();
    pageBody.replaceChildren(...view.parts.filter(Boolean), footer());
    barTitle.textContent = view.title;
    page.setAttribute('aria-label', view.title);
    page.hidden = false;
    page.scrollTop = 0;
    lock(true);
    const hash = '#' + (kind === 'card' ? 'card-page' : kind + '-' + key);
    if (push && !pushed) {
      history.pushState({fs: hash}, '', hash);
      pushed = true;
    } else {
      history.replaceState({fs: hash}, '', hash);
    }
    pageBody.querySelector('h1')?.focus({preventScroll: true});
    return true;
  }
  window.fsOpen = open;

  back.addEventListener('click', () => closePage());
  pageMenu.addEventListener('click', () => openMenu());

  function route() {
    const match = location.hash.match(/^#(area|things)-(.+)$/);
    if (match) return open(match[1], decodeURIComponent(match[2]), false);
    if (location.hash === '#card-page') return open('card', '', false);
    if (!page.hidden) {
      pushed = false;
      closePage();
    }
    return false;
  }
  window.addEventListener('popstate', () => {
    pushed = false;
    route();
  });

  /* ---------- the EXPLORE menu ---------- */
  const menu = el('div', null, 'fs-menu');
  menu.id = 'fs-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-modal', 'true');
  menu.setAttribute('aria-label', 'Explore');
  let menuOpener = null;

  function openMenu() {
    menuOpener = document.activeElement;
    buildMenu();
    menu.hidden = false;
    lock(true);
    document.getElementById('sidebar-open')?.setAttribute('aria-expanded', 'true');
    menu.querySelector('.fs-menu-close').focus({preventScroll: true});
  }
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    lock(!page.hidden);
    document.getElementById('sidebar-open')?.setAttribute('aria-expanded', 'false');
    if (menuOpener && document.contains(menuOpener)) menuOpener.focus?.({preventScroll: true});
  }
  window.fsMenu = {open: openMenu, close: closeMenu};

  // An item either opens a full-screen page, follows an in-page link that
  // the site's own router lands on, or switches to one of the site's views.
  function menuLink(label, action, count) {
    const item = action.href ? el('a', null, 'fs-link') : button('', 'fs-link');
    if (action.href) item.href = action.href;
    item.append(el('span', label));
    if (count) item.append(el('small', String(count)));
    item.addEventListener('click', event => {
      if (action.page) {
        event.preventDefault();
        open(action.page[0], action.page[1]);
        return;
      }
      closeMenu();
      if (action.tab) {
        closePage(() => document.querySelector('.tabbtn[data-tab="' + action.tab + '"]')?.click());
      } else if (!page.hidden) {
        event.preventDefault();
        closePage(() => document.querySelector('a[href="' + action.href + '"]:not(.fs-link)')?.click() ?? (location.hash = action.href));
      }
    });
    return item;
  }

  function group(label, items, startOpen) {
    const box = el('div', null, 'fs-group');
    const head = button('', 'fs-group-head');
    head.append(el('span', label), el('span', '⌄', 'fs-arrow'));
    const list = el('div', null, 'fs-group-list');
    const id = 'fs-group-' + window.__exploreSlug(label);
    list.id = id;
    head.setAttribute('aria-controls', id);
    head.setAttribute('aria-expanded', startOpen ? 'true' : 'false');
    list.hidden = !startOpen;
    head.addEventListener('click', () => {
      const openNow = list.hidden;
      list.hidden = !openNow;
      head.setAttribute('aria-expanded', String(openNow));
    });
    list.append(...items);
    box.append(head, list);
    return box;
  }

  function buildMenu() {
    const top = el('div', null, 'fs-menu-top');
    const close = button('×', 'fs-menu-close');
    close.setAttribute('aria-label', 'Close the menu');
    close.addEventListener('click', closeMenu);
    top.append(el('span', 'HOME RULE', 'fs-menu-brand'), close);

    const things = thingsToDo.map(([key, label]) => menuLink(label, {page: ['things', key]}, thingEntries(key).length));
    const neighborhoods = [];
    for (const state of ['DC', 'MD', 'VA']) {
      const inState = areas().filter(area => area.state === state);
      if (!inState.length) continue;
      neighborhoods.push(el('p', stateNames[state], 'fs-sub'));
      for (const area of inState) neighborhoods.push(menuLink(area.name, {page: ['area', area.slug]}, area.entries.length));
    }
    const explore = el('nav', null, 'fs-menu-block');
    explore.setAttribute('aria-label', 'Explore');
    explore.append(
      el('h2', 'EXPLORE'),
      group('Things to Do', things, true),
      group('Neighborhoods', neighborhoods),
      group('Events', [
        menuLink('Today in the DMV', {href: '#dmv-events'}),
        menuLink('Daily Trivia', {href: '#daily'}),
        menuLink('The Festival', {href: '#festival'})
      ]),
      group('Play', [
        menuLink('GameTraq', {tab: 'games'}),
        menuLink('Play Trivia', {href: '#trivia'}),
        menuLink('Leaderboard', {href: '#leaderboard'})
      ]),
      group('Plan Your Trip', [
        menuLink('Interactive Map', {href: '#map'}),
        menuLink('Home Rule Card', {page: ['card', '']}),
        menuLink('Venues', {href: '#venues'}),
        menuLink('Home Rule Sponsors', {href: '#explore-directory'})
      ])
    );
    const about = el('nav', null, 'fs-menu-block');
    about.setAttribute('aria-label', 'About');
    about.append(
      el('h2', 'ABOUT'),
      group('Home Rule', [
        menuLink('About Us', {href: '#about-us'}),
        menuLink('Meet Us', {href: '#meet-us'}),
        menuLink('Our People', {href: '#our-people'}),
        menuLink('The Foundation', {tab: 'foundation'})
      ]),
      menuLink('The Festival', {href: '#festival'}),
      menuLink('HR Records', {tab: 'records'}),
      menuLink('Home Rule Magazine', {href: '#magazine'})
    );
    const plain = el('div', null, 'fs-menu-plain');
    plain.append(
      menuLink('Neighborhood Guide', {href: '#explore'}),
      menuLink('Shop', {href: '#store'})
    );
    const tabs = [...document.querySelectorAll('.tabbtn[data-tab]')].map(tab => menuLink(tab.firstChild?.textContent.trim() || tab.dataset.tab, {tab: tab.dataset.tab}));
    if (tabs.length) plain.append(group('All sections', tabs));
    menu.replaceChildren(top, explore, about, plain);
  }

  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.hidden) closePage();
  });

  // The header's Menu button opens this menu instead of the old side drawer.
  document.addEventListener('click', event => {
    if (event.target.closest?.('#sidebar-open')) {
      event.preventDefault();
      event.stopPropagation();
      openMenu();
      return;
    }
    // Links to the Home Rule Card open its full-screen page.
    const link = event.target.closest?.('a[href="#card"], a[href="#card-signup"]');
    if (link && !link.closest('#fs-page')) {
      event.preventDefault();
      event.stopPropagation();
      open('card', '');
    }
  }, true);

  /* ---------- subscribe block and footer ---------- */
  function footer() {
    const wrap = el('div', null, 'fs-footer-wrap');
    const subscribe = el('section', null, 'fs-subscribe');
    subscribe.append(el('h2', 'Get DC Stories in your inbox'), el('p', 'New places, stories and events around the DMV.'));
    const form = el('form', null, 'fs-subscribe-form');
    form.noValidate = true;
    for (const [name, label, type, required] of [['email', 'Email', 'email', true], ['first', 'First name', 'text'], ['last', 'Last name', 'text'], ['zip', 'ZIP code', 'text']]) {
      const field = el('label');
      const input = el('input');
      input.name = name;
      input.type = type;
      input.required = !!required;
      if (name === 'zip') input.inputMode = 'numeric';
      if (name === 'email') input.autocomplete = 'email';
      field.append(el('span', label + (required ? ' *' : '')), input);
      form.append(field);
    }
    const send = el('button', 'SUBSCRIBE', 'fs-pink');
    send.type = 'submit';
    const note = el('p', '', 'fs-form-note');
    note.setAttribute('aria-live', 'polite');
    form.append(send, note);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const email = form.elements.email.value.trim();
      note.textContent = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
        ? 'Thanks. This is a demo, so nothing was sent.'
        : 'Please enter your email.';
    });
    subscribe.append(form);

    const foot = el('div', null, 'fs-footer');
    const logo = el('img');
    logo.src = '/dcstories/assets/logo-home-rule.svg';
    logo.alt = 'Home Rule Music and Film logo';
    const socials = el('div', null, 'fs-social');
    for (const [url, mark, label] of social) {
      const link = el('a', mark);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', label);
      socials.append(link);
    }
    const links = el('nav', null, 'fs-foot-links');
    links.setAttribute('aria-label', 'Footer');
    links.append(
      menuLink('Neighborhood Guide', {href: '#explore'}),
      menuLink('The Festival', {href: '#festival'}),
      menuLink('Our People', {href: '#our-people'}),
      menuLink('Contact Us', {href: '#meet-us'})
    );
    foot.append(logo, socials, el('p', 'Home Rule Music and Film Preservation Foundation · Home Rule Records, 702 Kennedy Street NW, Washington, DC'), links);
    wrap.append(subscribe, foot);
    return wrap;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.body.append(menu, page);
    const siteFooter = document.querySelector('body > footer');
    if (siteFooter) siteFooter.before(footer());
    const sidebarButton = document.getElementById('sidebar-open');
    if (sidebarButton) {
      sidebarButton.setAttribute('aria-controls', 'fs-menu');
      sidebarButton.setAttribute('aria-label', 'Open the Explore menu');
    }
    route();
  });
})();
