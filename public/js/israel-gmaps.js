/* IsraelStay — Interactive Google Maps JavaScript API Integration with Airbnb-Style Price-Pill Markers */
(function () {
  var GMAPS_API_KEY = 'AIzaSyAVD7jOqI4sACRbBDBcy06O4kjKd2RuJgk';
  var loadPromise = null;
  var authFailed = false;

  // Custom Mediterranean Blue & White Google Maps styling
  var MEDITERRANEAN_STYLES = [
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#B8DDF8' }] },
    { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#2B6CB0' }] },
    { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#F7FAFD' }] },
    { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#EDF5FB' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DDF0E8' }] },
    { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi.government', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#DDE8F3' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#E3EFFC' }] },
    { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#B7D4F2' }] },
    { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
    { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#0E1F3A' }] }
  ];

  var CITY_VIEWS = {
    'all': { lat: 31.48, lng: 35.02, zoom: 8 },
    'tel-aviv': { lat: 32.076, lng: 34.769, zoom: 13 },
    'jerusalem': { lat: 31.775, lng: 35.221, zoom: 14 },
    'eilat': { lat: 29.532, lng: 34.946, zoom: 12 },
    'dead-sea': { lat: 31.196, lng: 35.363, zoom: 13 },
    'galilee': { lat: 33.010, lng: 35.480, zoom: 10 },
    'kinneret': { lat: 32.815, lng: 35.565, zoom: 12 },
    'haifa': { lat: 32.720, lng: 34.985, zoom: 11 },
    'negev': { lat: 30.610, lng: 34.805, zoom: 10 },
    'herzliya': { lat: 32.255, lng: 34.840, zoom: 11 }
  };

  window.gm_authFailure = function () {
    authFailed = true;
    document.dispatchEvent(new CustomEvent('is-gmaps-fallback'));
  };

  function loadGoogleMaps(lang) {
    if (authFailed || !GMAPS_API_KEY || GMAPS_API_KEY.indexOf('__') === 0) {
      return Promise.reject(new Error('Google Maps API key unavailable'));
    }
    if (window.google && window.google.maps && window.google.maps.Map) {
      return Promise.resolve(window.google.maps);
    }
    if (loadPromise) return loadPromise;

    loadPromise = new Promise(function (resolve, reject) {
      var cbName = '__isGmapsReady';
      window[cbName] = function () {
        if (window.google && window.google.maps) resolve(window.google.maps);
        else reject(new Error('Google Maps SDK failed to initialize'));
      };
      var s = document.createElement('script');
      s.async = true;
      s.defer = true;
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(GMAPS_API_KEY) +
        '&language=' + (lang === 'he' ? 'he' : 'en') +
        '&region=IL&v=weekly&callback=' + cbName;
      s.onerror = function () { reject(new Error('Failed to load Google Maps script')); };
      document.head.appendChild(s);
    });
    return loadPromise;
  }

  function createPriceOverlayClass(gmaps) {
    function PricePinOverlay(opts) {
      this.position = new gmaps.LatLng(opts.lat, opts.lng);
      this.id = opts.id;
      this.label = opts.label;
      this.active = Boolean(opts.active);
      this.onClick = opts.onClick;
      this.div = null;
    }
    PricePinOverlay.prototype = new gmaps.OverlayView();
    PricePinOverlay.prototype.onAdd = function () {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gmap-price-pin' + (this.active ? ' active' : '');
      btn.setAttribute('data-pin', this.id);
      btn.textContent = this.label;
      var self = this;
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (self.onClick) self.onClick(self.id);
      });
      this.div = btn;
      this.getPanes().overlayMouseTarget.appendChild(btn);
    };
    PricePinOverlay.prototype.draw = function () {
      if (!this.div) return;
      var proj = this.getProjection();
      if (!proj) return;
      var pt = proj.fromLatLngToDivPixel(this.position);
      if (pt) {
        this.div.style.left = pt.x + 'px';
        this.div.style.top = pt.y + 'px';
      }
    };
    PricePinOverlay.prototype.setActive = function (isAct) {
      this.active = Boolean(isAct);
      if (this.div) this.div.classList.toggle('active', this.active);
    };
    PricePinOverlay.prototype.onRemove = function () {
      if (this.div && this.div.parentNode) {
        this.div.parentNode.removeChild(this.div);
      }
      this.div = null;
    };
    return PricePinOverlay;
  }

  var mapInst = null;
  var mapHostEl = null;
  var overlays = [];
  var lastKey = '';

  function clearOverlays() {
    overlays.forEach(function (ov) { try { ov.setMap(null); } catch (e) {} });
    overlays = [];
  }

  async function renderInto(containerEl, opts) {
    var lang = opts.lang === 'en' ? 'en' : 'he';
    var stays = opts.stays || [];
    var destFilter = opts.destFilter || 'all';
    var activePinId = opts.activePinId || (stays[0] && stays[0].id) || '';
    var onSelect = opts.onSelect;

    try {
      var gmaps = await loadGoogleMaps(lang);
      if (authFailed) throw new Error('auth failure');

      if (!mapInst || mapHostEl !== containerEl) {
        mapHostEl = containerEl;
        containerEl.innerHTML = '';
        var view = CITY_VIEWS[destFilter] || CITY_VIEWS.all;
        mapInst = new gmaps.Map(containerEl, {
          center: { lat: view.lat, lng: view.lng },
          zoom: view.zoom,
          styles: MEDITERRANEAN_STYLES,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: 'greedy',
          clickableIcons: false
        });
      }

      var OverlayCls = createPriceOverlayClass(gmaps);
      clearOverlays();

      var bounds = new gmaps.LatLngBounds();
      var validCount = 0;

      stays.forEach(function (st) {
        if (!st.coords) return;
        validCount++;
        var priceLbl = lang === 'he' ? ('₪' + st.price.toLocaleString('he-IL')) : ('$' + Math.round(st.price / 3.65));
        var ov = new OverlayCls({
          lat: st.coords.lat,
          lng: st.coords.lng,
          id: st.id,
          label: priceLbl,
          active: st.id === activePinId,
          onClick: onSelect
        });
        ov.setMap(mapInst);
        overlays.push(ov);
        bounds.extend(new gmaps.LatLng(st.coords.lat, st.coords.lng));
      });

      var fitKey = destFilter + ':' + stays.map(function (s) { return s.id; }).join(',');
      if (fitKey !== lastKey) {
        lastKey = fitKey;
        if (validCount === 1 && stays[0] && stays[0].coords) {
          mapInst.panTo(stays[0].coords);
          mapInst.setZoom(14);
        } else if (destFilter !== 'all' && CITY_VIEWS[destFilter]) {
          mapInst.panTo({ lat: CITY_VIEWS[destFilter].lat, lng: CITY_VIEWS[destFilter].lng });
          mapInst.setZoom(CITY_VIEWS[destFilter].zoom);
        } else if (validCount > 1) {
          mapInst.fitBounds(bounds, { top: 68, right: 32, bottom: 112, left: 32 });
        }
      }
      return true;
    } catch (err) {
      console.warn('Google Maps fallback active:', err && err.message);
      return false;
    }
  }

  function highlightPin(id, pan) {
    overlays.forEach(function (ov) {
      var match = ov.id === id;
      ov.setActive(match);
      if (match && pan && mapInst) {
        mapInst.panTo(ov.position);
      }
    });
  }

  function destroy() {
    clearOverlays();
    mapInst = null;
    mapHostEl = null;
    lastKey = '';
  }

  window.ISGoogleMaps = {
    renderInto: renderInto,
    highlightPin: highlightPin,
    destroy: destroy,
    setKey: function (k) { GMAPS_API_KEY = k; }
  };
})();
