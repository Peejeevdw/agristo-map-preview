// Shared Mapbox setup for the Agristo location markers.
// - Clusters use Mapbox circle+count layers (still aggregated by GeoJSON source)
// - Unclustered points use DOM-based mapboxgl.Marker pills (full HTML control,
//   no stretchable-image quirks)

window.AgristoMap = (function () {
  const BRAND = {
    pin: '#1A1A1A',
    pinHover: '#1A1A1A',   // same as default — active = default black
    ring: '#ffffff',
    text: '#ffffff',
  };

  // Inject pill CSS once
  if (typeof document !== 'undefined' && !document.getElementById('ag-pill-styles')) {
    const s = document.createElement('style');
    s.id = 'ag-pill-styles';
    s.textContent = `
      .ag-pin {
        display: flex;
        flex-direction: column;
        align-items: center;
        --ag-bg: ${BRAND.pin};
        transition: opacity .2s;
      }
      .ag-pill {
        background: var(--ag-bg);
        color: ${BRAND.ring};
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 1px;
        text-transform: uppercase;
        padding: 6px 12px;
        border-radius: 999px;
        border: 3px solid ${BRAND.ring};
        box-shadow: 0 4px 14px rgba(0,0,0,.18);
        cursor: pointer;
        white-space: nowrap;
        user-select: none;
        transition: transform .18s cubic-bezier(.2,.7,.3,1), box-shadow .18s;
        transform-origin: center bottom;
        will-change: transform;
      }
      .ag-pin-stem {
        width: 2px;
        height: 9px;
        background: var(--ag-bg);
        margin-top: 2px;
      }
      .ag-pin-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--ag-bg);
        border: 2px solid ${BRAND.ring};
        box-shadow: 0 3px 6px rgba(0,0,0,.22);
        margin-top: -1px;
      }
      .ag-pill:hover,
      .ag-pin.is-hover .ag-pill,
      .ag-pin.is-selected .ag-pill {
        background: #ffffff;
        color: #1A1A1A;
        border-color: #1A1A1A;
        transform: scale(1.08);
        box-shadow: 0 10px 24px rgba(0,0,0,.28);
      }
      .ag-pin.is-hidden { display: none !important; }
      .mapboxgl-marker { z-index: 2; }
    `;
    document.head.appendChild(s);
  }

  function featuresFromLocations() {
    return window.LOCATIONS.map((loc, i) => ({
      type: 'Feature',
      id: i,
      properties: { ...loc, locId: loc.id },
      geometry: { type: 'Point', coordinates: loc.coords },
    }));
  }

  function init(container, opts = {}) {
    if (!window.mapboxgl) throw new Error('mapbox-gl not loaded yet');
    mapboxgl.accessToken = window.MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container,
      style: window.MAPBOX_STYLE,
      center: opts.center || [10, 38],
      zoom: opts.zoom != null ? opts.zoom : 1.35,
      minZoom: 1,
      attributionControl: false,
      cooperativeGestures: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      projection: opts.projection || 'mercator',
    });

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');

    // Marker management state
    const domMarkers = new Map();          // locId -> { marker, el, loc }
    const states = new Map();              // locId -> { hover, selected }
    let visibleFilter = null;              // (loc) => boolean, or null
    const handlers = { click: null, hover: null, leave: null };

    function applyState(locId) {
      const entry = domMarkers.get(locId);
      if (!entry) return;
      const s = states.get(locId) || {};
      entry.el.classList.toggle('is-hover', !!s.hover);
      entry.el.classList.toggle('is-selected', !!s.selected);
    }
    function applyAllStates() { domMarkers.forEach((_, id) => applyState(id)); }
    function applyVisibility() {
      domMarkers.forEach(({ el, loc }) => {
        const visible = !visibleFilter || visibleFilter(loc);
        el.classList.toggle('is-hidden', !visible);
      });
    }

    function createPillEl(loc) {
      const wrapper = document.createElement('div');
      wrapper.className = 'ag-pin';
      wrapper.setAttribute('data-loc', loc.id);

      const pill = document.createElement('div');
      pill.className = 'ag-pill';
      pill.textContent = loc.city;

      const stem = document.createElement('div');
      stem.className = 'ag-pin-stem';

      const dot = document.createElement('div');
      dot.className = 'ag-pin-dot';

      wrapper.appendChild(pill);
      wrapper.appendChild(stem);
      wrapper.appendChild(dot);

      pill.addEventListener('mouseenter', (e) => handlers.hover && handlers.hover(loc, e));
      pill.addEventListener('mouseleave', (e) => handlers.leave && handlers.leave(loc, e));
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.click && handlers.click(loc, e);
      });
      return wrapper;
    }

    function updateMarkers() {
      const src = map.getSource('agristo');
      if (!src) return;
      // querySourceFeatures returns rendered features for the source within
      // the current viewport — including aggregated cluster features.
      const features = map.querySourceFeatures('agristo');
      const seen = new Set();
      features.forEach((f) => {
        if (f.properties.cluster) return;          // skip clusters
        const locId = f.properties.locId || f.properties.id;
        if (seen.has(locId)) return;               // dedupe across tiles
        seen.add(locId);
        const loc = window.LOCATIONS.find((l) => l.id === locId);
        if (!loc) return;
        if (!domMarkers.has(locId)) {
          const el = createPillEl(loc);
          const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom', offset: [0, 0] })
            .setLngLat(loc.coords)
            .addTo(map);
          domMarkers.set(locId, { marker, el, loc });
        }
      });
      // Remove markers for ids no longer visible (now part of a cluster)
      domMarkers.forEach((entry, id) => {
        if (!seen.has(id)) {
          entry.marker.remove();
          domMarkers.delete(id);
        }
      });
      applyAllStates();
      applyVisibility();
      scheduleResolve();
    }

    // ── Collision resolution ─────────────────────────────────────────────
    // Visually overlapping pills get pushed vertically apart. Runs on every
    // map move (rAF-throttled). Without this, close-by sites like the three
    // Belgian plants stack on top of each other when zoomed in.
    let rafId = null;
    function scheduleResolve() {
      if (rafId != null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        resolveOverlaps();
      });
    }
    function resolveOverlaps() {
      // Collect fixed obstacles: cluster bubbles rendered by the Mapbox layer.
      // We sample them via querySourceFeatures and treat each cluster as a
      // bounding box that pill markers must steer clear of.
      const seenClusters = new Set();
      const obstacles = [];
      try {
        const all = map.querySourceFeatures('agristo');
        all.forEach((f) => {
          if (!f.properties || !f.properties.cluster) return;
          const id = f.properties.cluster_id;
          if (seenClusters.has(id)) return;
          seenClusters.add(id);
          const pt = map.project(f.geometry.coordinates);
          // Cluster radius matches the circle-radius step expression
          const n = f.properties.point_count || 1;
          const r = n < 4 ? 22 : n < 8 ? 26 : 32;
          const size = (r + 3) * 2; // include 3px outline
          obstacles.push({
            x: pt.x, y: pt.y,
            w: size, h: size,
            pushY: 0,
            isCluster: true,
          });
        });
      } catch (_) {}

      const items = [];
      domMarkers.forEach((entry) => {
        const op = parseFloat(entry.el.style.opacity || '1');
        if (op < 0.05 || entry.el.classList.contains('is-hidden')) {
          entry.marker.setOffset([0, 0]);
          return;
        }
        const pt = map.project(entry.loc.coords);
        const w = entry.el.offsetWidth || 80;
        const h = entry.el.offsetHeight || 28;
        items.push({ entry, x: pt.x, y: pt.y, w, h, pushY: 0 });
      });
      // Sort pills north → south so the southern of two stacks shifts down
      items.sort((a, b) => a.y - b.y);
      // Clusters are placed first as immovable obstacles
      const placed = obstacles.slice();
      const gap = 6;
      items.forEach((it) => {
        for (let iter = 0; iter < 12; iter++) {
          let conflict = false;
          const ay = it.y + it.pushY;
          for (const p of placed) {
            const py = p.y + p.pushY;
            const dx = Math.abs(it.x - p.x);
            const dy = Math.abs(ay - py);
            const minDx = (it.w + p.w) / 2 + gap;
            const minDy = (it.h + p.h) / 2 + gap;
            if (dx < minDx && dy < minDy) {
              it.pushY = (py - it.y) + minDy;
              conflict = true;
              break;
            }
          }
          if (!conflict) break;
        }
        placed.push(it);
        it.entry.marker.setOffset([0, it.pushY]);
      });
    }

    return new Promise((resolve) => {
      map.on('load', () => {
        // Strip basemap labels (no country/city names from the base style)
        const style = map.getStyle();
        if (style && style.layers) {
          style.layers.forEach((layer) => {
            if (layer.type === 'symbol') {
              try { map.setLayoutProperty(layer.id, 'visibility', 'none'); } catch (_) {}
            }
          });
        }

        map.addSource('agristo', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: featuresFromLocations() },
          cluster: opts.cluster !== false,
          clusterMaxZoom: 8,    // stay clustered longer — declutters dense
                                // regions like the BE/FR sites
          clusterRadius: 50,
        });

        // Cluster bubble — circle + count
        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'agristo',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': BRAND.pin,
            'circle-radius': ['step', ['get', 'point_count'], 22, 4, 26, 8, 32],
            'circle-stroke-width': 3,
            'circle-stroke-color': BRAND.ring,
          },
        });
        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'agristo',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': '{point_count_abbreviated}',
            'text-size': 14,
            'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
            'text-allow-overlap': true,
          },
          paint: { 'text-color': BRAND.text },
        });

        // Sync DOM markers with source data on every relevant event
        const tryUpdate = () => updateMarkers();
        map.on('sourcedata', (e) => {
          if (e.sourceId === 'agristo' && map.isSourceLoaded('agristo')) tryUpdate();
        });
        map.on('moveend', tryUpdate);
        map.on('zoomend', tryUpdate);
        map.on('move', scheduleResolve);
        tryUpdate();

        // Cluster click → zoom in
        map.on('click', 'clusters', (e) => {
          const f = map.queryRenderedFeatures(e.point, { layers: ['clusters'] })[0];
          if (!f) return;
          map.getSource('agristo').getClusterExpansionZoom(f.properties.cluster_id, (err, zoom) => {
            if (err) return;
            map.easeTo({ center: f.geometry.coordinates, zoom });
          });
        });
        map.on('mouseenter', 'clusters', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'clusters', () => { map.getCanvas().style.cursor = ''; });

        resolve({
          map,
          on(type, fn) { handlers[type] = fn; },
          setState(locId, patch) {
            const prev = states.get(locId) || {};
            states.set(locId, { ...prev, ...patch });
            applyState(locId);
          },
          clearState(locId) {
            states.delete(locId);
            applyState(locId);
          },
          setVisible(predicate) {
            visibleFilter = predicate || null;
            applyVisibility();
          },
          setData(features) {
            const src = map.getSource('agristo');
            if (src) src.setData({ type: 'FeatureCollection', features });
            // forced re-sync after data swap
            setTimeout(updateMarkers, 50);
          },
          updateMarkers,
        });
      });
    });
  }

  // Helper: fit map to a list of locations with padding.
  function fitTo(map, locations, padding = 60) {
    if (!locations.length) return;
    if (locations.length === 1) {
      map.flyTo({ center: locations[0].coords, zoom: 8, duration: 1200 });
      return;
    }
    const b = new mapboxgl.LngLatBounds();
    locations.forEach((l) => b.extend(l.coords));
    map.fitBounds(b, { padding, duration: 1200, maxZoom: 6.5 });
  }

  return { init, fitTo, BRAND, featuresFromLocations };
})();
