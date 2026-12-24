/* =========================================================
   ARIA TOWNHOUSE — 주변 21곳 지도 (Leaflet · OpenStreetMap)
   /location/ 페이지 전용 · 2026-12-24 분리
   ========================================================= */
(function () {
  'use strict';

  function toArray(list) { return Array.prototype.slice.call(list || []); }

  function initMap() {
    var mapEl = document.getElementById('ariaMap');
    var listEl = document.getElementById('pinList');
    var fallbackEl = document.getElementById('mapFallback');
    var boxEl = document.querySelector('.map-box');
    var detailsEl = document.getElementById('pinDetails');
    var items = listEl ? toArray(listEl.querySelectorAll('[data-pin]')) : [];
    var filterBtns = toArray(document.querySelectorAll('.fchip[data-filter]'));

    function showFallback() {
      if (boxEl) boxEl.classList.add('is-fallback');
      if (fallbackEl) fallbackEl.hidden = false;
      if (detailsEl) detailsEl.open = true;
    }

    if (!window.L || !mapEl || !items.length) { showFallback(); return; }

    var homeEl = items.filter(function (el) { return el.getAttribute('data-cat') === 'home'; })[0] || items[0];
    var site = [parseFloat(homeEl.getAttribute('data-lat')), parseFloat(homeEl.getAttribute('data-lng'))];
    var map = L.map(mapEl, { center: site, zoom: 13, scrollWheelZoom: false });
    window.__ariaMap = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, minZoom: 10,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);
    if (map.attributionControl && map.attributionControl.setPrefix) map.attributionControl.setPrefix(false);

    var markers = [];
    items.forEach(function (el) {
      var cat = el.getAttribute('data-cat');
      var lat = parseFloat(el.getAttribute('data-lat'));
      var lng = parseFloat(el.getAttribute('data-lng'));
      var name = el.getAttribute('data-name') || '';
      var meta = el.getAttribute('data-meta') || '';
      var emoji = el.getAttribute('data-emoji') || '📍';
      var isHome = (cat === 'home');
      var size = isHome ? 40 : 32;
      var icon = L.divIcon({
        className: 'mpin-wrap',
        html: '<span class="mpin mpin-' + cat + (isHome ? ' is-home' : '') + '" aria-hidden="true">' + emoji + '</span>',
        iconSize: [size, size],
        iconAnchor: [size / 2, size - 3],
        popupAnchor: [0, -(size - 2)]
      });
      var marker = L.marker([lat, lng], { icon: icon, title: name, alt: name });
      var naver = 'https://map.naver.com/p/search/' + encodeURIComponent(name + ' 파주');
      marker.bindPopup(
        '<div class="mpop"><b>' + name + '</b><span>' + meta + '</span>' +
        '<a href="' + naver + '" target="_blank" rel="noopener">네이버지도에서 보기 →</a></div>',
        { closeButton: false }
      );
      marker.addTo(map);
      markers.push({ el: el, marker: marker, cat: cat, lat: lat, lng: lng });

      var pinBtn = el.querySelector('.pin-btn');
      if (pinBtn) {
        pinBtn.addEventListener('click', function () {
          map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
          marker.openPopup();
          if (mapEl.scrollIntoView) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    });

    function haversine(la1, lo1, la2, lo2) {
      var R = 6371000, toRad = Math.PI / 180;
      var dLat = (la2 - la1) * toRad, dLng = (lo2 - lo1) * toRad;
      var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(la1 * toRad) * Math.cos(la2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return 2 * R * Math.asin(Math.sqrt(a));
    }

    function applyFilter(cat) {
      var bounds = [], local = [];
      markers.forEach(function (o) {
        var showMarker = (o.cat === 'home') || (cat === 'all') || (o.cat === cat);
        if (showMarker) {
          if (!map.hasLayer(o.marker)) o.marker.addTo(map);
          bounds.push([o.lat, o.lng]);
          if (o.cat !== 'home' && haversine(site[0], site[1], o.lat, o.lng) <= 3000) local.push([o.lat, o.lng]);
        } else if (map.hasLayer(o.marker)) {
          map.removeLayer(o.marker);
        }
        o.el.hidden = (cat === 'all') ? false : (o.cat !== cat);
      });
      filterBtns.forEach(function (b) {
        var on = b.getAttribute('data-filter') === cat;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      map.closePopup();
      var fitSet = (cat === 'all' && local.length > 2) ? local.concat([site]) : bounds;
      if (fitSet.length === 1) map.setView(fitSet[0], 16);
      else if (fitSet.length > 1) map.fitBounds(fitSet, { padding: [20, 20], maxZoom: 15 });
    }

    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
    });

    toArray(document.querySelectorAll('[data-map-go]')).forEach(function (goBtn) {
      goBtn.addEventListener('click', function () {
        var targetName = goBtn.getAttribute('data-map-go');
        applyFilter('all');
        var found = markers.filter(function (o) { return o.el.getAttribute('data-name') === targetName; })[0];
        if (found) {
          map.setView([found.lat, found.lng], 16, { animate: true });
          found.marker.openPopup();
        }
        var mapSec = document.getElementById('map');
        if (mapSec) mapSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    applyFilter('all');
    setTimeout(function () { map.invalidateSize(); }, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMap);
  } else {
    initMap();
  }
})();
