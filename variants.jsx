// Six interaction-pattern variants for the Agristo locations map.
// Each variant mounts its own Mapbox map via AgristoMap.init, which returns
// a wrapper { map, on, setState, setVisible, setData } — DOM-pill markers
// for unclustered points + native cluster circles.

const { useEffect, useRef, useState, useMemo, useCallback } = React;

const LOCS = window.LOCATIONS;
const REGIONS = window.REGIONS;

const FONT_STACK = '"Helvetica Neue", Helvetica, Arial, sans-serif';

// ---------------------------------------------------------------------------
// Shared UI atoms
// ---------------------------------------------------------------------------

const ChromeHeader = ({ title, subtitle, extra }) => (
  <div style={{
    position: 'absolute', top: 0, left: 0, right: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 28px',
    background: 'linear-gradient(to bottom, rgba(255,255,255,.95) 0%, rgba(255,255,255,.85) 60%, rgba(255,255,255,0) 100%)',
    pointerEvents: 'none',
    zIndex: 5,
    fontFamily: FONT_STACK,
  }}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, pointerEvents: 'auto' }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%', background: '#0f3027',
        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: 14, letterSpacing: 0.5, transform: 'translateY(4px)'
      }}>A</div>
      <div>
        <div style={{ fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: '#0f3027', fontWeight: 600 }}>
          Agristo · {title}
        </div>
        {subtitle && <div style={{ fontSize: 11, color: 'rgba(15,48,39,.55)', marginTop: 2 }}>{subtitle}</div>}
      </div>
    </div>
    {extra && <div style={{ pointerEvents: 'auto' }}>{extra}</div>}
  </div>
);

const FlagDot = ({ code }) => {
  const map = { BE: '🇧🇪', NL: '🇳🇱', FR: '🇫🇷', US: '🇺🇸', IN: '🇮🇳' };
  return <span style={{ fontSize: 14, lineHeight: 1, filter: 'saturate(.85)' }}>{map[code] || '🌐'}</span>;
};

const LocationCard = ({ loc, compact, onClose }) => (
  <div style={{
    fontFamily: FONT_STACK,
    background: '#fff',
    borderRadius: 10,
    boxShadow: '0 18px 50px rgba(15,48,39,.18), 0 2px 6px rgba(15,48,39,.08)',
    padding: compact ? '14px 16px' : '20px 22px',
    width: compact ? 260 : 320,
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <FlagDot code={loc.countryCode} />
      <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.55)' }}>
        {loc.type}
      </div>
      {onClose && (
        <button onClick={onClose} style={{
          marginLeft: 'auto', background: 'transparent', border: 'none', cursor: 'pointer',
          fontSize: 16, color: 'rgba(15,48,39,.4)', padding: 2, lineHeight: 1
        }}>×</button>
      )}
    </div>
    <div style={{ fontSize: compact ? 16 : 19, fontWeight: 600, color: '#0f3027', marginBottom: 8, letterSpacing: -0.2 }}>
      {loc.name}
    </div>
    <div style={{ fontSize: 13, color: 'rgba(15,48,39,.7)', lineHeight: 1.45 }}>
      {loc.addressLine}<br/>
      {loc.postal}<br/>
      {loc.country}
    </div>
    <div style={{
      marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(15,48,39,.08)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontSize: 12, color: '#0f3027', fontWeight: 600, letterSpacing: 0.5,
      cursor: 'pointer'
    }}>
      <span>View location</span>
      <span style={{ fontSize: 14 }}>→</span>
    </div>
  </div>
);

const DetailDrawer = ({ loc, onClose, side = 'right' }) => (
  <div style={{
    position: 'absolute', top: 0, bottom: 0, [side]: 0,
    width: 380, background: '#fff',
    boxShadow: side === 'right'
      ? '-20px 0 60px rgba(15,48,39,.18)'
      : '20px 0 60px rgba(15,48,39,.18)',
    padding: '32px 32px 28px',
    fontFamily: FONT_STACK,
    zIndex: 10,
    display: 'flex', flexDirection: 'column',
    animation: 'agristoSlideIn .3s cubic-bezier(.2,.7,.3,1)',
  }}>
    <style>{`@keyframes agristoSlideIn {from{transform:translateX(${side === 'right' ? '100%' : '-100%'});opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
    <button onClick={onClose} style={{
      position: 'absolute', top: 18, right: 18,
      background: 'transparent', border: 'none', cursor: 'pointer',
      fontSize: 22, color: 'rgba(15,48,39,.5)', padding: 4, lineHeight: 1,
    }}>×</button>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
      <FlagDot code={loc.countryCode} />
      <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.55)' }}>
        {loc.country} · {loc.type}
      </div>
    </div>
    <div style={{ fontSize: 28, fontWeight: 600, color: '#0f3027', letterSpacing: -0.5, lineHeight: 1.1, marginBottom: 24 }}>
      {loc.name}
    </div>
    <div style={{
      background: 'repeating-linear-gradient(45deg, #ecebe5 0 8px, #f3f2ed 8px 16px)',
      borderRadius: 8, height: 180, marginBottom: 22,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'ui-monospace, monospace', fontSize: 11, color: 'rgba(15,48,39,.5)'
    }}>[ facility photo ]</div>
    <div style={{ fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.5)', marginBottom: 6 }}>
      Address
    </div>
    <div style={{ fontSize: 14, color: '#0f3027', lineHeight: 1.55, marginBottom: 24 }}>
      {loc.addressLine}<br/>
      {loc.postal}<br/>
      {loc.country}
    </div>
    <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
      <button style={{
        flex: 1, padding: '12px 16px', borderRadius: 6, border: 'none',
        background: '#0f3027', color: '#fff', fontWeight: 600, fontSize: 13,
        letterSpacing: 0.3, cursor: 'pointer', fontFamily: FONT_STACK,
      }}>Open detail page →</button>
      <button style={{
        padding: '12px 16px', borderRadius: 6,
        border: '1px solid rgba(15,48,39,.15)', background: '#fff',
        color: '#0f3027', fontWeight: 600, fontSize: 13,
        cursor: 'pointer', fontFamily: FONT_STACK,
      }}>Directions</button>
    </div>
  </div>
);

// useMapboxMap → returns [containerRef, agristo] where agristo = {map, on, setState, setVisible, setData}
const useMapboxMap = (opts = {}) => {
  const containerRef = useRef(null);
  const [agristo, setAgristo] = useState(null);

  useEffect(() => {
    if (!containerRef.current) return;
    let bundle;
    let cancelled = false;
    window.AgristoMap.init(containerRef.current, opts).then((created) => {
      if (cancelled) { created.map.remove(); return; }
      bundle = created;
      setAgristo(created);
    });
    return () => {
      cancelled = true;
      if (bundle) bundle.map.remove();
    };
    // eslint-disable-next-line
  }, []);

  return [containerRef, agristo];
};

// ===========================================================================
// VARIANT 1 — Hover tooltip, click for detail
// ===========================================================================

const Variant1 = () => {
  const [containerRef, ag] = useMapboxMap();
  const [hover, setHover] = useState(null);
  const [opened, setOpened] = useState(null);

  useEffect(() => {
    if (!ag) return;
    ag.on('hover', (loc) => {
      const pt = ag.map.project(loc.coords);
      setHover({ loc, x: pt.x, y: pt.y });
    });
    ag.on('leave', () => setHover(null));
    ag.on('click', (loc) => setOpened(loc));
  }, [ag]);

  // Reposition tooltip on map move so it follows the marker
  useEffect(() => {
    if (!ag || !hover) return;
    const reposition = () => {
      const pt = ag.map.project(hover.loc.coords);
      setHover((h) => h ? { ...h, x: pt.x, y: pt.y } : h);
    };
    ag.map.on('move', reposition);
    return () => ag.map.off('move', reposition);
  }, [ag, hover && hover.loc.id]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <ChromeHeader title="Hover tooltip" subtitle="Hover een vestiging — klik voor de detailpagina" />
      {hover && (
        <div style={{
          position: 'absolute',
          left: hover.x + 14,
          top: hover.y - 16,
          transform: 'translateY(-100%)',
          pointerEvents: 'none',
          zIndex: 4,
        }}>
          <LocationCard loc={hover.loc} compact />
        </div>
      )}
      {opened && <DetailDrawer loc={opened} onClose={() => setOpened(null)} />}
    </div>
  );
};

// ===========================================================================
// VARIANT 2 — List + map synced
// ===========================================================================

const Variant2 = () => {
  const [containerRef, ag] = useMapboxMap({ center: [12, 30], zoom: 1.2 });
  const [hoveredId, setHoveredId] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!ag) return;
    ag.on('hover', (loc) => setHoveredId(loc.id));
    ag.on('leave', () => setHoveredId(null));
    ag.on('click', (loc) => {
      setSelected(loc);
      ag.map.flyTo({ center: loc.coords, zoom: 6, duration: 900 });
    });
  }, [ag]);

  // Reflect hover/selected state on the markers
  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => {
      ag.setState(loc.id, {
        hover: loc.id === hoveredId,
        selected: !!(selected && selected.id === loc.id),
      });
    });
  }, [ag, hoveredId, selected]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', fontFamily: FONT_STACK, overflow: 'hidden' }}>
      <aside style={{
        width: 340, height: '100%', background: '#fff',
        borderRight: '1px solid rgba(15,48,39,.08)',
        display: 'flex', flexDirection: 'column',
        zIndex: 2, position: 'relative',
      }}>
        <div style={{ padding: '24px 24px 18px', borderBottom: '1px solid rgba(15,48,39,.08)' }}>
          <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#0f3027', fontWeight: 600 }}>
            Agristo · Locations
          </div>
          <div style={{ marginTop: 8, fontSize: 22, fontWeight: 600, color: '#0f3027', letterSpacing: -0.4 }}>
            {LOCS.length} vestigingen
          </div>
          <div style={{ marginTop: 4, fontSize: 12, color: 'rgba(15,48,39,.55)' }}>
            In 5 landen wereldwijd
          </div>
        </div>
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {LOCS.map((loc) => {
            const active = hoveredId === loc.id || (selected && selected.id === loc.id);
            return (
              <div key={loc.id}
                onMouseEnter={() => setHoveredId(loc.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  setSelected(loc);
                  if (ag) ag.map.flyTo({ center: loc.coords, zoom: 6, duration: 900 });
                }}
                style={{
                  padding: '14px 24px',
                  cursor: 'pointer',
                  background: active ? 'rgba(196,122,58,.08)' : 'transparent',
                  borderLeft: `3px solid ${active ? '#c47a3a' : 'transparent'}`,
                  transition: 'background .15s',
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <FlagDot code={loc.countryCode} />
                  <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.55)' }}>
                    {loc.country} · {loc.type}
                  </div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#0f3027' }}>{loc.name}</div>
                <div style={{ fontSize: 12, color: 'rgba(15,48,39,.6)', marginTop: 2 }}>
                  {loc.addressLine}, {loc.postal}
                </div>
              </div>
            );
          })}
        </div>
      </aside>
      <div style={{ flex: 1, position: 'relative' }}>
        <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
        {selected && <DetailDrawer loc={selected} onClose={() => setSelected(null)} />}
      </div>
    </div>
  );
};

// ===========================================================================
// VARIANT 3 — Spotlight (dim everything else)
// ===========================================================================

const Variant3 = () => {
  const [containerRef, ag] = useMapboxMap({ center: [10, 38], zoom: 1.5 });
  const [spotlight, setSpotlight] = useState(null);

  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => {
      setSpotlight(loc);
      ag.map.flyTo({ center: loc.coords, zoom: 5.5, duration: 1100, padding: { right: 360 } });
    });
  }, [ag]);

  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => {
      ag.setState(loc.id, { selected: !!(spotlight && spotlight.id === loc.id) });
    });
  }, [ag, spotlight]);

  const close = () => {
    setSpotlight(null);
    if (ag) ag.map.flyTo({ center: [10, 38], zoom: 1.5, duration: 900, padding: { right: 0 } });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', fontFamily: FONT_STACK }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <div style={{
        position: 'absolute', inset: 0,
        background: spotlight ? 'rgba(15,48,39,.32)' : 'transparent',
        transition: 'background .35s',
        pointerEvents: spotlight ? 'auto' : 'none',
        zIndex: 3,
      }} onClick={close} />
      <ChromeHeader title="Spotlight" subtitle="Klik op een marker — alles anders vervaagt" />
      {spotlight && (
        <div style={{
          position: 'absolute', top: '50%', right: 32, transform: 'translateY(-50%)',
          zIndex: 6,
        }}>
          <div style={{
            background: '#fff', borderRadius: 14,
            boxShadow: '0 30px 80px rgba(15,48,39,.28)',
            padding: 28, width: 320,
            animation: 'agSpotlight .35s cubic-bezier(.2,.7,.3,1)'
          }}>
            <style>{`@keyframes agSpotlight {from{transform:translate(20px,0);opacity:0}to{transform:translate(0);opacity:1}}`}</style>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <FlagDot code={spotlight.countryCode} />
              <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.55)' }}>
                {spotlight.country} · {spotlight.type}
              </div>
              <button onClick={close} style={{
                marginLeft: 'auto', background: 'transparent', border: 'none', cursor: 'pointer',
                fontSize: 20, color: 'rgba(15,48,39,.5)', lineHeight: 1,
              }}>×</button>
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#0f3027', letterSpacing: -0.4, lineHeight: 1.15, marginBottom: 16 }}>
              {spotlight.name}
            </div>
            <div style={{ fontSize: 13, color: 'rgba(15,48,39,.7)', lineHeight: 1.55, marginBottom: 22 }}>
              {spotlight.addressLine}<br/>{spotlight.postal}<br/>{spotlight.country}
            </div>
            <button style={{
              width: '100%', padding: '12px 16px', borderRadius: 6, border: 'none',
              background: '#0f3027', color: '#fff', fontWeight: 600, fontSize: 13,
              cursor: 'pointer', fontFamily: FONT_STACK, letterSpacing: 0.3,
            }}>View location →</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// VARIANT 4 — Bottom dock carousel
// ===========================================================================

const Variant4 = () => {
  const [containerRef, ag] = useMapboxMap({ center: [10, 38], zoom: 1.5 });
  const [activeId, setActiveId] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => activate(loc.id));
  }, [ag]);

  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => ag.setState(loc.id, { selected: loc.id === activeId }));
  }, [ag, activeId]);

  const activate = (id) => {
    const loc = LOCS.find((l) => l.id === id);
    if (!loc) return;
    setActiveId(id);
    if (ag) ag.map.flyTo({ center: loc.coords, zoom: 6, duration: 1100, padding: { bottom: 200 } });
    const el = scrollRef.current && scrollRef.current.querySelector(`[data-loc="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', fontFamily: FONT_STACK }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <ChromeHeader title="Bottom dock" subtitle="Klik een kaart om naar die vestiging te vliegen" />
      <div ref={scrollRef} style={{
        position: 'absolute', bottom: 24, left: 24, right: 24,
        display: 'flex', gap: 14, overflowX: 'auto', overflowY: 'visible',
        padding: '8px 0 12px',
        zIndex: 3,
        scrollSnapType: 'x mandatory',
      }}>
        {LOCS.map((loc) => {
          const active = loc.id === activeId;
          return (
            <div key={loc.id} data-loc={loc.id}
              onClick={() => activate(loc.id)}
              onMouseEnter={() => ag && ag.setState(loc.id, { hover: true })}
              onMouseLeave={() => ag && ag.setState(loc.id, { hover: false })}
              style={{
                flex: '0 0 240px',
                background: '#fff',
                borderRadius: 10,
                padding: '14px 16px',
                cursor: 'pointer',
                scrollSnapAlign: 'center',
                boxShadow: active
                  ? '0 18px 48px rgba(15,48,39,.22), 0 0 0 2px #c47a3a'
                  : '0 8px 24px rgba(15,48,39,.12)',
                transform: active ? 'translateY(-6px)' : 'none',
                transition: 'transform .22s, box-shadow .22s',
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <FlagDot code={loc.countryCode} />
                <div style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(15,48,39,.55)' }}>
                  {loc.country}
                </div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#0f3027', marginBottom: 4 }}>{loc.name}</div>
              <div style={{ fontSize: 12, color: 'rgba(15,48,39,.6)', lineHeight: 1.4 }}>
                {loc.addressLine}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ===========================================================================
// VARIANT 5 — Regional tabs
// ===========================================================================

const Variant5 = () => {
  const [containerRef, ag] = useMapboxMap({ center: [10, 38], zoom: 1.3 });
  const [region, setRegion] = useState('all');
  const [hover, setHover] = useState(null);

  useEffect(() => {
    if (!ag) return;
    const filtered = region === 'all' ? LOCS : LOCS.filter((l) => l.region === region);
    // Rebuild source so clustering only considers visible features
    ag.setData(window.AgristoMap.featuresFromLocations().filter((f) =>
      region === 'all' ? true : f.properties.region === region
    ));
    ag.setVisible((loc) => region === 'all' || loc.region === region);
    if (filtered.length > 0) window.AgristoMap.fitTo(ag.map, filtered, region === 'all' ? 90 : 140);
  }, [ag, region]);

  useEffect(() => {
    if (!ag) return;
    ag.on('hover', (loc) => {
      const pt = ag.map.project(loc.coords);
      setHover({ loc, x: pt.x, y: pt.y });
    });
    ag.on('leave', () => setHover(null));
  }, [ag]);

  const counts = useMemo(() => {
    const c = { all: LOCS.length };
    LOCS.forEach((l) => { c[l.region] = (c[l.region] || 0) + 1; });
    return c;
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', fontFamily: FONT_STACK }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <ChromeHeader title="Regional tabs" subtitle="Filter per regio — kaart zoomt automatisch" extra={
        <div style={{
          display: 'flex', gap: 4, background: '#fff', padding: 4, borderRadius: 999,
          boxShadow: '0 6px 20px rgba(15,48,39,.12)',
        }}>
          {REGIONS.map((r) => (
            <button key={r.id} onClick={() => setRegion(r.id)} style={{
              padding: '8px 16px', borderRadius: 999, border: 'none',
              background: region === r.id ? '#0f3027' : 'transparent',
              color: region === r.id ? '#fff' : '#0f3027',
              fontSize: 12, fontWeight: 600, letterSpacing: 0.3, cursor: 'pointer',
              fontFamily: FONT_STACK, transition: 'background .2s, color .2s',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              {r.label}
              <span style={{
                fontSize: 10,
                background: region === r.id ? 'rgba(255,255,255,.18)' : 'rgba(15,48,39,.08)',
                padding: '2px 6px', borderRadius: 999, minWidth: 16, textAlign: 'center'
              }}>{counts[r.id] || 0}</span>
            </button>
          ))}
        </div>
      } />
      {hover && (
        <div style={{
          position: 'absolute', left: hover.x + 14, top: hover.y - 16,
          transform: 'translateY(-100%)', pointerEvents: 'none', zIndex: 4,
        }}>
          <LocationCard loc={hover.loc} compact />
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// VARIANT 6 — Click to focus (gekozen patroon — geen search)
// ===========================================================================

const Variant6 = () => {
  const [containerRef, ag] = useMapboxMap({ center: [10, 38], zoom: 1.5 });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => ag.setState(loc.id, { selected: !!(selected && selected.id === loc.id) }));
  }, [ag, selected]);

  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => pick(loc));
  }, [ag]);

  const pick = (loc) => {
    setSelected(loc);
    if (ag) ag.map.flyTo({ center: loc.coords, zoom: 6, duration: 1100 });
  };

  const close = () => {
    setSelected(null);
    if (ag) ag.map.flyTo({ center: [10, 38], zoom: 1.5, duration: 900 });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', fontFamily: FONT_STACK }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <ChromeHeader title="Click to focus" subtitle="Klik op een vestiging — kaart vliegt erheen, details verschijnen" />

      {selected && (
        <div style={{
          position: 'absolute', top: 100, left: '50%', transform: 'translateX(-50%)',
          zIndex: 4,
          animation: 'agV6Pop .28s cubic-bezier(.2,.7,.3,1)'
        }}>
          <style>{`@keyframes agV6Pop {from{transform:translate(-50%, -12px);opacity:0}to{transform:translate(-50%, 0);opacity:1}}`}</style>
          <LocationCard loc={selected} compact onClose={close} />
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// VARIANT 7 — Globe (auto-rotating, click to focus)
// ===========================================================================

const Variant7 = () => {
  const [containerRef, ag] = useMapboxMap({
    projection: 'globe',
    zoom: 1.5,
    center: [10, 30],
  });
  const [selected, setSelected] = useState(null);
  const [spinning, setSpinning] = useState(true);
  const userInteractingRef = useRef(false);
  const selectedRef = useRef(null);
  const spinningRef = useRef(true);
  selectedRef.current = selected;
  spinningRef.current = spinning;

  // Set fog/atmosphere: a clean white "space" (no stars, no blue) so the
  // globe sits on the artboard's warm-white background.
  useEffect(() => {
    if (!ag) return;
    try {
      ag.map.setFog({
        'color': '#ffffff',
        'high-color': '#ffffff',
        'space-color': '#f5f3ec',
        'horizon-blend': 0.05,
        'star-intensity': 0,
      });
    } catch (_) {}
  }, [ag]);

  // Auto-rotation loop — uses easeTo + moveend to chain frames
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const secondsPerRevolution = 180;
    const maxSpinZoom = 5;
    const slowSpinZoom = 3;

    function spinGlobe() {
      if (!spinningRef.current) return;
      if (userInteractingRef.current) return;
      if (selectedRef.current) return;
      const zoom = map.getZoom();
      if (zoom >= maxSpinZoom) return;
      let dps = 360 / secondsPerRevolution;
      if (zoom > slowSpinZoom) {
        dps *= (maxSpinZoom - zoom) / (maxSpinZoom - slowSpinZoom);
      }
      const center = map.getCenter();
      center.lng -= dps;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    }

    const onMouseDown = () => { userInteractingRef.current = true; };
    const onMouseUp = () => { userInteractingRef.current = false; spinGlobe(); };
    const onDragEnd = () => { userInteractingRef.current = false; spinGlobe(); };
    const onMoveEnd = () => { spinGlobe(); };

    map.on('mousedown', onMouseDown);
    map.on('mouseup', onMouseUp);
    map.on('dragend', onDragEnd);
    map.on('moveend', onMoveEnd);

    spinGlobe();
    return () => {
      map.off('mousedown', onMouseDown);
      map.off('mouseup', onMouseUp);
      map.off('dragend', onDragEnd);
      map.off('moveend', onMoveEnd);
    };
  }, [ag, spinning]);

  // Click marker → fly + open card
  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => {
      setSelected(loc);
      ag.map.flyTo({ center: loc.coords, zoom: 3.5, duration: 1500 });
    });
  }, [ag]);

  // Reflect selected state on markers
  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => ag.setState(loc.id, { selected: !!(selected && selected.id === loc.id) }));
  }, [ag, selected]);

  // Hide pills on the back hemisphere of the globe — fade smoothly at the
  // horizon so they don't pop in/out.
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const update = () => {
      const c = map.getCenter();
      const clatR = c.lat * Math.PI / 180;
      const sinC = Math.sin(clatR), cosC = Math.cos(clatR);
      const container = map.getContainer();
      LOCS.forEach((loc) => {
        const el = container.querySelector(`.ag-pin[data-loc="${loc.id}"]`);
        if (!el) return;
        const dLngR = (loc.coords[0] - c.lng) * Math.PI / 180;
        const mlatR = loc.coords[1] * Math.PI / 180;
        const cosAngle = sinC * Math.sin(mlatR) + cosC * Math.cos(mlatR) * Math.cos(dLngR);
        const t = Math.max(0, Math.min(1, cosAngle / 0.15));
        el.style.opacity = String(t);
        el.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
      });
    };
    map.on('move', update);
    map.on('render', update);
    update();
    return () => {
      map.off('move', update);
      map.off('render', update);
    };
  }, [ag]);

  const close = () => {
    setSelected(null);
    if (ag) ag.map.flyTo({ center: [10, 30], zoom: 1.5, duration: 1200 });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', fontFamily: FONT_STACK, background: '#f5f3ec' }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      <ChromeHeader title="Globe" subtitle="3D wereldbol — draait langzaam tot interactie" extra={
        <button onClick={() => setSpinning((s) => !s)} style={{
          padding: '8px 14px', borderRadius: 999, border: 'none',
          background: '#fff', color: '#0f3027',
          fontSize: 11, fontWeight: 600, letterSpacing: 1, cursor: 'pointer',
          fontFamily: FONT_STACK, textTransform: 'uppercase',
          boxShadow: '0 6px 20px rgba(15,48,39,.12)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%',
            background: spinning ? '#7fb09a' : '#c47a3a',
            animation: spinning ? 'agSpinDot 1.6s infinite ease-in-out' : 'none',
            display: 'inline-block',
          }} />
          <style>{`@keyframes agSpinDot {0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}`}</style>
          {spinning ? 'Auto-rotating' : 'Paused'}
        </button>
      } />

      {selected && (
        <div style={{
          position: 'absolute', top: 100, left: '50%', transform: 'translateX(-50%)',
          zIndex: 4,
          animation: 'agV6Pop .28s cubic-bezier(.2,.7,.3,1)',
        }}>
          <LocationCard loc={selected} compact onClose={close} />
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// VARIANT 8 — Page section (globe embedded in marketing layout)
// ===========================================================================

const Variant8 = () => {
  const [containerRef, ag] = useMapboxMap({
    projection: 'globe',
    zoom: 1.7,
    center: [10, 25],
  });
  const userInteractingRef = useRef(false);
  const selectedRef = useRef(null);
  const [selected, setSelected] = useState(null);
  selectedRef.current = selected;
  const DEFAULT_VIEW = { center: [10, 25], zoom: 1.7 };

  // Page section — allow drag to rotate AND manual zoom (scroll + buttons).
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    map.scrollZoom.enable();
    map.doubleClickZoom.enable();
    map.dragPan.enable();
    map.boxZoom.disable();
    map.touchZoomRotate.enableRotation();
    // Add zoom +/- controls
    if (!map._agNavCtrl) {
      const nav = new mapboxgl.NavigationControl({ showCompass: false, showZoom: true });
      map.addControl(nav, 'top-right');
      map._agNavCtrl = nav;
    }
  }, [ag]);

  // No atmospheric glow — fog colors match the artboard background so the
  // globe edge sits cleanly on the page section without a soft halo.
  useEffect(() => {
    if (!ag) return;
    try {
      ag.map.setFog({
        'color': '#f5f3ec',
        'high-color': '#f5f3ec',
        'space-color': '#f5f3ec',
        'horizon-blend': 0,
        'star-intensity': 0,
      });
    } catch (_) {}
  }, [ag]);

  // Constant auto-rotation — pauses when hovering the section, when a card
  // is open, or while the user is dragging.
  const spinGlobeRef = useRef(null);
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const secondsPerRevolution = 200;
    function spinGlobe() {
      if (userInteractingRef.current) return;
      if (selectedRef.current) return;
      const zoom = map.getZoom();
      if (zoom >= 5) return;
      const dps = 360 / secondsPerRevolution;
      const center = map.getCenter();
      center.lng -= dps;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    }
    spinGlobeRef.current = spinGlobe;

    const onMoveEnd = () => { spinGlobe(); };
    const onMouseDown = () => { userInteractingRef.current = true; map.stop(); };
    const onDragEnd = () => { /* keep paused while hovering — resume handled on mouseleave */ };

    map.on('moveend', onMoveEnd);
    map.on('mousedown', onMouseDown);
    map.on('dragend', onDragEnd);

    spinGlobe();
    return () => {
      map.off('moveend', onMoveEnd);
      map.off('mousedown', onMouseDown);
      map.off('dragend', onDragEnd);
    };
  }, [ag]);

  // Pause / resume controls invoked by the section's hover state.
  // Closing the card or leaving the area DOES NOT reset the view — user
  // keeps the zoom/pan they had.
  const pauseGlobe = useCallback(() => {
    userInteractingRef.current = true;
    if (ag) ag.map.stop();
  }, [ag]);
  const resumeGlobe = useCallback(() => {
    userInteractingRef.current = false;
    if (spinGlobeRef.current) spinGlobeRef.current();
  }, [ag]);

  // Click marker → show card (don't move the map; user stays where they were)
  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => {
      setSelected(loc);
    });
  }, [ag]);

  // Reflect selected state on the marker
  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => ag.setState(loc.id, { selected: !!(selected && selected.id === loc.id) }));
  }, [ag, selected]);

  // Hide pills on back hemisphere — keep front-facing ones clickable
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const update = () => {
      const c = map.getCenter();
      const clatR = c.lat * Math.PI / 180;
      const sinC = Math.sin(clatR), cosC = Math.cos(clatR);
      const container = map.getContainer();
      LOCS.forEach((loc) => {
        const el = container.querySelector(`.ag-pin[data-loc="${loc.id}"]`);
        if (!el) return;
        const dLngR = (loc.coords[0] - c.lng) * Math.PI / 180;
        const mlatR = loc.coords[1] * Math.PI / 180;
        const cosAngle = sinC * Math.sin(mlatR) + cosC * Math.cos(mlatR) * Math.cos(dLngR);
        const t = Math.max(0, Math.min(1, cosAngle / 0.15));
        el.style.opacity = String(t);
        el.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
      });
    };
    map.on('move', update);
    map.on('render', update);
    update();
    return () => {
      map.off('move', update);
      map.off('render', update);
    };
  }, [ag]);

  return (
    <div style={{
      width: '100%', height: '100%', background: '#f5f3ec', fontFamily: FONT_STACK,
      display: 'flex', alignItems: 'center',
    }}>
      <div style={{
        width: '100%', maxWidth: 1280, margin: '0 auto',
        padding: '0 80px',
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center',
      }}>
        {/* LEFT — heading + body copy */}
        <div style={{ paddingLeft: 24 }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 28 }}>
            <span style={{
              position: 'absolute',
              left: -28, top: '50%', transform: 'translateY(-58%)',
              width: 78, height: 78, borderRadius: '50%',
              background: '#FBC91B',
              zIndex: 0,
            }} />
            <h2 style={{
              position: 'relative', zIndex: 1,
              margin: 0, fontSize: 38, fontWeight: 800,
              color: '#1A1A1A', letterSpacing: -0.5,
              fontFamily: FONT_STACK,
            }}>Waar groeien we?</h2>
          </div>
          <p style={{
            fontSize: 16, lineHeight: 1.65, color: '#3b3b3b',
            maxWidth: 460, margin: 0, fontFamily: FONT_STACK, fontWeight: 400,
          }}>
            Waar je ook frietjes tegenkomt, de kans is groot dat onze
            Potatoholics er iets mee te maken hebben. Van onze vestigingen
            in België en Nederland tot onze groeiende wortels in Frankrijk,
            de VS en India: we brengen lokale expertise naar het wereldtoneel
            van de aardappel. Samen laten we de Potatoverse wereldwijd
            groeien — met één frietje en één glimlach tegelijk.
          </p>
        </div>

        {/* RIGHT — globe */}
        <div
          onMouseEnter={pauseGlobe}
          onMouseLeave={resumeGlobe}
          style={{
            position: 'relative',
            aspectRatio: '1 / 1',
            width: '100%',
            maxWidth: 560,
            marginLeft: 'auto',
          }}>
          <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
          {selected && (
            <div style={{
              position: 'absolute', top: 12, left: 12, zIndex: 6,
              animation: 'agV8Pop .28s cubic-bezier(.2,.7,.3,1)',
            }}>
              <style>{`@keyframes agV8Pop {from{transform:translateY(-8px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
              <LocationCard
                loc={selected}
                onClose={() => setSelected(null)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


// ===========================================================================
// VARIANT 9 — Page section + location list (synced with globe markers)
// ===========================================================================

const Variant9 = () => {
  const [containerRef, ag] = useMapboxMap({
    projection: 'globe',
    zoom: 1.7,
    center: [10, 25],
  });
  const userInteractingRef = useRef(false);
  const selectedRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  selectedRef.current = selected;
  const DEFAULT_VIEW = { center: [10, 25], zoom: 1.7 };

  // Allow drag + zoom on the globe
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    map.scrollZoom.enable();
    map.doubleClickZoom.enable();
    map.dragPan.enable();
    map.boxZoom.disable();
    map.touchZoomRotate.enableRotation();
    if (!map._agNavCtrl) {
      const nav = new mapboxgl.NavigationControl({ showCompass: false, showZoom: true });
      map.addControl(nav, 'top-right');
      map._agNavCtrl = nav;
    }
  }, [ag]);

  // No atmospheric glow
  useEffect(() => {
    if (!ag) return;
    try {
      ag.map.setFog({
        'color': '#f5f3ec',
        'high-color': '#f5f3ec',
        'space-color': '#f5f3ec',
        'horizon-blend': 0,
        'star-intensity': 0,
      });
    } catch (_) {}
  }, [ag]);

  // Auto-rotation (pauses on section hover or when a card is open)
  const spinGlobeRef = useRef(null);
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const secondsPerRevolution = 220;
    function spinGlobe() {
      if (userInteractingRef.current) return;
      if (selectedRef.current) return;
      const zoom = map.getZoom();
      if (zoom >= 5) return;
      const dps = 360 / secondsPerRevolution;
      const center = map.getCenter();
      center.lng -= dps;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    }
    spinGlobeRef.current = spinGlobe;
    const onMoveEnd = () => { spinGlobe(); };
    const onMouseDown = () => { userInteractingRef.current = true; map.stop(); };
    map.on('moveend', onMoveEnd);
    map.on('mousedown', onMouseDown);
    spinGlobe();
    return () => {
      map.off('moveend', onMoveEnd);
      map.off('mousedown', onMouseDown);
    };
  }, [ag]);

  const pauseGlobe = useCallback(() => {
    userInteractingRef.current = true;
    if (ag) ag.map.stop();
  }, [ag]);
  const resumeGlobe = useCallback(() => {
    userInteractingRef.current = false;
    if (spinGlobeRef.current) spinGlobeRef.current();
  }, [ag]);

  // Marker interactions
  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => setSelected(loc));
    ag.on('hover', (loc) => setHoveredId(loc.id));
    ag.on('leave', () => setHoveredId(null));
  }, [ag]);

  // Mirror hovered + selected state onto markers
  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => {
      ag.setState(loc.id, {
        hover: loc.id === hoveredId,
        selected: !!(selected && selected.id === loc.id),
      });
    });
  }, [ag, hoveredId, selected]);

  // Hide pills on back hemisphere
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const update = () => {
      const c = map.getCenter();
      const clatR = c.lat * Math.PI / 180;
      const sinC = Math.sin(clatR), cosC = Math.cos(clatR);
      const container = map.getContainer();
      LOCS.forEach((loc) => {
        const el = container.querySelector(`.ag-pin[data-loc="${loc.id}"]`);
        if (!el) return;
        const dLngR = (loc.coords[0] - c.lng) * Math.PI / 180;
        const mlatR = loc.coords[1] * Math.PI / 180;
        const cosAngle = sinC * Math.sin(mlatR) + cosC * Math.cos(mlatR) * Math.cos(dLngR);
        const t = Math.max(0, Math.min(1, cosAngle / 0.15));
        el.style.opacity = String(t);
        el.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
      });
    };
    map.on('move', update);
    map.on('render', update);
    update();
    return () => {
      map.off('move', update);
      map.off('render', update);
    };
  }, [ag]);

  // List → globe interactions. Hover only highlights the marker; the globe
  // only moves on click (less restless on the eye).
  const zoomFor = (loc) => (loc.region === 'Europe' ? 9 : 1.7);
  const handleRowEnter = (loc) => {
    setHoveredId(loc.id);
  };
  const handleRowLeave = () => setHoveredId(null);
  const handleRowClick = (loc) => {
    setSelected(loc);
    if (ag) {
      ag.map.flyTo({
        center: loc.coords,
        zoom: zoomFor(loc),
        duration: 1500,
      });
    }
  };

  return (
    <div
      onMouseEnter={pauseGlobe}
      onMouseLeave={resumeGlobe}
      style={{
        width: '100%', height: '100%', background: '#f5f3ec', fontFamily: FONT_STACK,
        display: 'flex', alignItems: 'center',
      }}>
      <div style={{
        width: '100%', maxWidth: 1320, margin: '0 auto',
        padding: '48px 80px',
        display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 56, alignItems: 'center',
      }}>
        {/* LEFT — heading + body + location list */}
        <div style={{ paddingLeft: 24 }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 20 }}>
            <span style={{
              position: 'absolute',
              left: -28, top: '50%', transform: 'translateY(-58%)',
              width: 72, height: 72, borderRadius: '50%',
              background: '#FBC91B',
              zIndex: 0,
            }} />
            <h2 style={{
              position: 'relative', zIndex: 1,
              margin: 0, fontSize: 34, fontWeight: 800,
              color: '#1A1A1A', letterSpacing: -0.5,
              fontFamily: FONT_STACK,
            }}>Waar groeien we?</h2>
          </div>
          <p style={{
            fontSize: 14, lineHeight: 1.6, color: '#3b3b3b',
            maxWidth: 480, margin: '0 0 28px 0', fontFamily: FONT_STACK,
          }}>
            Van onze vestigingen in België en Nederland tot onze groeiende
            wortels in Frankrijk, de VS en India — we brengen lokale expertise
            naar het wereldtoneel van de aardappel.
          </p>

          {/* Location list — column-flow so Belgian sites stack in column 1 */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: 'repeat(4, auto)',
            gridAutoFlow: 'column',
            gap: '2px 16px',
            maxWidth: 520,
            borderTop: '1px solid rgba(0,0,0,.08)',
            paddingTop: 4,
          }}>
            {LOCS.map((loc) => {
              const isHover = hoveredId === loc.id;
              const isActive = selected && selected.id === loc.id;
              return (
                <div key={loc.id}
                  onMouseEnter={() => handleRowEnter(loc)}
                  onMouseLeave={handleRowLeave}
                  onClick={() => handleRowClick(loc)}
                  style={{
                    padding: '10px 12px',
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: isActive ? 'rgba(26,26,26,.06)' : (isHover ? 'rgba(26,26,26,.035)' : 'transparent'),
                    borderRadius: 6,
                    cursor: 'pointer',
                    transition: 'background .15s',
                    borderBottom: '1px solid rgba(0,0,0,.05)',
                  }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: isActive || isHover ? '#1A1A1A' : 'rgba(0,0,0,.25)',
                    transition: 'background .15s',
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 13, fontWeight: 700, color: '#1A1A1A',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{loc.city}</div>
                    <div style={{ fontSize: 11, color: 'rgba(0,0,0,.5)', marginTop: 1 }}>
                      {loc.country}
                    </div>
                  </div>
                  <div style={{
                    fontSize: 9, color: 'rgba(0,0,0,.45)', letterSpacing: 1,
                    textTransform: 'uppercase', fontWeight: 600,
                  }}>{loc.type === 'Headquarters' ? 'HQ' : 'Plant'}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT — globe. Sizes to fill the right column on big viewports,
            but never overflows vertically. */}
        <div style={{
          position: 'relative',
          aspectRatio: '1 / 1',
          width: '100%',
          maxHeight: 'calc(100vh - 120px)',
          marginLeft: 'auto',
        }}>
          <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
          {selected && (
            <div style={{
              position: 'absolute', top: 12, left: 12, zIndex: 6,
              animation: 'agV8Pop .28s cubic-bezier(.2,.7,.3,1)',
            }}>
              <LocationCard
                loc={selected}
                onClose={() => setSelected(null)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


// ===========================================================================
// VARIANT 10 — Mobile (responsive section, stacked layout, bottom-sheet card)
// ===========================================================================

const Variant10 = () => {
  const [containerRef, ag] = useMapboxMap({
    projection: 'globe',
    zoom: 0.4,           // smaller default — globe fits comfortably in a
                         // mobile-width container
    center: [10, 25],
  });
  const userInteractingRef = useRef(false);
  const selectedRef = useRef(null);
  const [selected, setSelected] = useState(null);
  selectedRef.current = selected;

  // Touch-friendly map controls. scrollZoom OFF so vertical page scroll
  // passes through the globe; pinch + double-tap zoom stay enabled.
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    map.scrollZoom.disable();
    map.doubleClickZoom.enable();
    map.dragPan.enable();
    map.boxZoom.disable();
    map.touchZoomRotate.enable();
  }, [ag]);

  // No atmospheric glow
  useEffect(() => {
    if (!ag) return;
    try {
      ag.map.setFog({
        'color': '#f5f3ec',
        'high-color': '#f5f3ec',
        'space-color': '#f5f3ec',
        'horizon-blend': 0,
        'star-intensity': 0,
      });
    } catch (_) {}
  }, [ag]);

  // Auto-rotation — pause on touch, resume after a short idle window
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const secondsPerRevolution = 240;
    let resumeTimer = null;
    function spinGlobe() {
      if (userInteractingRef.current) return;
      if (selectedRef.current) return;
      const zoom = map.getZoom();
      if (zoom >= 5) return;
      const dps = 360 / secondsPerRevolution;
      const center = map.getCenter();
      center.lng -= dps;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    }
    const onTouchStart = () => {
      userInteractingRef.current = true;
      map.stop();
      if (resumeTimer) clearTimeout(resumeTimer);
    };
    const onTouchEnd = () => {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        userInteractingRef.current = false;
        spinGlobe();
      }, 2500);
    };
    map.on('moveend', () => spinGlobe());
    map.on('mousedown', onTouchStart);
    map.on('mouseup', onTouchEnd);
    map.on('touchstart', onTouchStart);
    map.on('touchend', onTouchEnd);
    spinGlobe();
    return () => {
      if (resumeTimer) clearTimeout(resumeTimer);
    };
  }, [ag]);

  // Tap marker → open card
  useEffect(() => {
    if (!ag) return;
    ag.on('click', (loc) => setSelected(loc));
  }, [ag]);

  // Reflect selected state on markers
  useEffect(() => {
    if (!ag) return;
    LOCS.forEach((loc) => ag.setState(loc.id, { selected: !!(selected && selected.id === loc.id) }));
  }, [ag, selected]);

  // Hide pills on back hemisphere
  useEffect(() => {
    if (!ag) return;
    const map = ag.map;
    const update = () => {
      const c = map.getCenter();
      const clatR = c.lat * Math.PI / 180;
      const sinC = Math.sin(clatR), cosC = Math.cos(clatR);
      const container = map.getContainer();
      LOCS.forEach((loc) => {
        const el = container.querySelector(`.ag-pin[data-loc="${loc.id}"]`);
        if (!el) return;
        const dLngR = (loc.coords[0] - c.lng) * Math.PI / 180;
        const mlatR = loc.coords[1] * Math.PI / 180;
        const cosAngle = sinC * Math.sin(mlatR) + cosC * Math.cos(mlatR) * Math.cos(dLngR);
        const t = Math.max(0, Math.min(1, cosAngle / 0.15));
        el.style.opacity = String(t);
        el.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
      });
    };
    map.on('move', update);
    map.on('render', update);
    update();
    return () => {
      map.off('move', update);
      map.off('render', update);
    };
  }, [ag]);

  const zoomFor = (loc) => (loc.region === 'Europe' ? 9 : 1.7);
  const handleListClick = (loc) => {
    setSelected(loc);
    if (ag) {
      ag.map.flyTo({
        center: loc.coords,
        zoom: zoomFor(loc),
        duration: 1400,
      });
    }
  };

  return (
    <div style={{
      position: 'relative',
      width: '100%', height: '100%',
      background: '#f5f3ec',
      fontFamily: FONT_STACK,
      overflow: 'hidden',
    }}>
      {/* Scroll container (everything except the sticky bottom sheet) */}
      <div style={{
        position: 'absolute', inset: 0,
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        paddingBottom: selected ? 280 : 0,
        transition: 'padding-bottom .3s',
      }}>
        {/* Hero header */}
        <div style={{ padding: '40px 28px 20px' }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 14 }}>
            <span style={{
              position: 'absolute',
              left: -16, top: '50%', transform: 'translateY(-58%)',
              width: 54, height: 54, borderRadius: '50%',
              background: '#FBC91B', zIndex: 0,
            }} />
            <h2 style={{
              position: 'relative', zIndex: 1,
              margin: 0, fontSize: 26, fontWeight: 800,
              color: '#1A1A1A', letterSpacing: -0.4,
              fontFamily: FONT_STACK,
            }}>Waar groeien we?</h2>
          </div>
          <p style={{
            fontSize: 14, lineHeight: 1.55, color: '#3b3b3b',
            margin: 0, fontFamily: FONT_STACK,
          }}>
            Van België en Nederland tot Frankrijk, de VS en India — we
            brengen lokale expertise naar het wereldtoneel van de aardappel.
          </p>
        </div>

        {/* Globe */}
        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          background: '#f5f3ec',
        }}>
          <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
        </div>

        {/* Locations list */}
        <div style={{ padding: '12px 16px 40px' }}>
          <div style={{
            fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase',
            color: 'rgba(0,0,0,.5)', fontWeight: 600,
            padding: '8px 12px 4px',
          }}>
            {LOCS.length} vestigingen
          </div>
          {LOCS.map((loc) => {
            const isActive = selected && selected.id === loc.id;
            return (
              <div key={loc.id}
                onClick={() => handleListClick(loc)}
                style={{
                  padding: '14px 12px',
                  display: 'flex', alignItems: 'center', gap: 12,
                  borderBottom: '1px solid rgba(0,0,0,.08)',
                  background: isActive ? 'rgba(26,26,26,.06)' : 'transparent',
                  cursor: 'pointer',
                }}>
                <span style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: isActive ? '#1A1A1A' : 'rgba(0,0,0,.25)',
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#1A1A1A' }}>
                    {loc.city}
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(0,0,0,.55)', marginTop: 2 }}>
                    {loc.country} · {loc.type === 'Headquarters' ? 'HQ' : 'Plant'}
                  </div>
                </div>
                <span style={{ color: 'rgba(0,0,0,.35)', fontSize: 16 }}>→</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom-sheet card */}
      {selected && (
        <div style={{
          position: 'absolute', left: 12, right: 12, bottom: 12,
          zIndex: 20,
          animation: 'agV10Slide .35s cubic-bezier(.2,.7,.3,1)',
        }}>
          <style>{`@keyframes agV10Slide {from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
          <LocationCard loc={selected} onClose={() => setSelected(null)} />
        </div>
      )}
    </div>
  );
};

Object.assign(window, { Variant1, Variant2, Variant3, Variant4, Variant5, Variant6, Variant7, Variant8, Variant9, Variant10 });
