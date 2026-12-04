window.createExploreMap = function (coordinates, places, showStory) {
  const map = L.map('realmap', {scrollWheelZoom: false, maxZoom: 18}).setView([38.92, -77.02], 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18, attribution: '© OpenStreetMap contributors'
  }).addTo(map);
  const markers = L.layerGroup().addTo(map);
  const preferred = 'Home Rule Preferred';
  const photos = {
    hrrecords: '/dcstories/assets/hr-records-storefront.svg',
    'festival-grounds': '/dcstories/assets/festival-couple-walter-reed-2025.svg'
  };
  let layer = 'all';

  const icon = (html, className) => L.divIcon({
    className: '', html: '<span class="explore-marker ' + className + '">' + html + '</span>',
    iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -22]
  });
  function popup(place) {
    const content = document.createElement('div');
    content.className = 'map-pop';
    if (photos[place.id]) {
      const image = document.createElement('img');
      image.src = photos[place.id];
      image.alt = '';
      content.append(image);
    }
    const title = document.createElement('b');
    title.textContent = place.name;
    const address = document.createElement('p');
    address.textContent = place.where;
    content.append(title, address);
    if (place.assignedTier === preferred) {
      const badge = document.createElement('span');
      badge.className = 'explore-badge';
      badge.textContent = preferred;
      content.append(badge);
    }
    const website = window.exploreWebsiteLink?.(place);
    if (website) {
      const action = document.createElement('p');
      action.append(website);
      content.append(action);
    }
    return content;
  }
  function open(place) {
    showStory(place.id);
    L.popup({offset: [0, -22]}).setLatLng(coordinates[place.id]).setContent(popup(place)).openOn(map);
  }
  function clusterPopup(places) {
    const menu = document.createElement('div');
    menu.className = 'explore-cluster-list';
    for (const place of places) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = place.name + (place.assignedTier === preferred ? ' · ' + preferred : '');
      button.addEventListener('click', () => open(place));
      menu.append(button);
    }
    return menu;
  }
  function render() {
    markers.clearLayers();
    const groups = [];
    for (const place of places) {
      const ll = coordinates[place.id];
      if (!ll || (layer === 'preferred' && place.assignedTier !== preferred) ||
          (layer === 'community' && place.assignedTier === preferred)) continue;
      const pixel = map.project(ll);
      const group = groups.find(item => item.pixel.distanceTo(pixel) < 47);
      if (group) group.places.push(place);
      else groups.push({pixel, ll, places: [place]});
    }
    for (const group of groups) {
      const entries = group.places;
      if (entries.length === 1) {
        const place = entries[0];
        const image = photos[place.id];
        const html = image ? '<img src="' + image + '" alt="">' : '●';
        const isPreferred = place.assignedTier === preferred;
        L.marker(group.ll, {
          icon: icon(html, isPreferred ? 'preferred' : ''),
          title: place.name + (isPreferred ? ' · ' + preferred : ''),
          alt: place.name
        }).on('click', () => open(place)).addTo(markers);
        continue;
      }
      const center = L.latLngBounds(entries.map(place => coordinates[place.id])).getCenter();
      L.marker(center, {
        icon: icon(entries.length, 'cluster'),
        title: entries.length + ' nearby places', alt: entries.length + ' nearby places'
      }).on('click', () => {
        const bounds = L.latLngBounds(entries.map(place => coordinates[place.id]));
        if (map.getZoom() < map.getMaxZoom() && !bounds.getSouthWest().equals(bounds.getNorthEast())) {
          map.setView(center, Math.min(map.getMaxZoom(), map.getZoom() + 2));
        } else {
          L.popup().setLatLng(center).setContent(clusterPopup(entries)).openOn(map);
        }
      }).addTo(markers);
    }
  }
  function setLayer(value) {
    layer = value;
    document.querySelectorAll('[data-explore-layer]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.exploreLayer === layer));
    });
    map.closePopup();
    render();
  }
  document.querySelectorAll('[data-explore-layer]').forEach(button => {
    button.addEventListener('click', () => setLayer(button.dataset.exploreLayer));
  });
  map.on('zoomend', render);
  render();
  return {
    resize: () => map.invalidateSize(),
    focus(id, value) {
      const place = places.find(entry => entry.id === id);
      if (!place || !coordinates[id]) return false;
      setLayer(value || 'all');
      map.invalidateSize();
      map.setView(coordinates[id], 16);
      open(place);
      return true;
    }
  };
};
