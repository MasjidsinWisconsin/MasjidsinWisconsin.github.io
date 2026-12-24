/* ── Mouse-wheel zoom. Load right after leaflet.js.
   Every zoom is Leaflet's own short zoom animation, towards the mouse — the same as the Zoom In / Zoom Out
   buttons — one whole level at a time:
     • a classic wheel: one level per click, every click — quick clicks are never lost; clicks that come while
       a zoom is animating are added to where it is heading and follow straight after it
     • a smooth-scrolling mouse or a touchpad (one scroll = a long stream of small, uneven steps, with a
       fading tail): one level per flick, as soon as the flick is clear; the tail never adds levels; a new
       flick inside the same stream (the steps growing again) zooms again
     • a few tiny steps the wrong way at the start of a flick (some mice send them) don't zoom
   Clicks are told from streams by their size: a wheel sends the same big step (about 100 px) every time.
   (Leaflet's own handler zoomed again for every 40 ms of a stream — several jumps per flick — and a glide
   that stretched the map with the stream showed two tile levels at once, with seams.) ── */
(function(){
  const GAP = 260;     // ms of quiet that ends a scroll
  const P = L.Map.ScrollWheelZoom.prototype;
  P._onWheelScroll = function(e){
    L.DomEvent.stop(e);
    const map = this._map, now = performance.now();
    // how far, in screen pixels (positive = zoom in): one classic wheel click is about 100
    const d = -e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1 / (window.devicePixelRatio || 1));
    if(!d) return;
    const a = Math.abs(d), dir = Math.sign(d);
    let g = this._g;
    if(!g || now - g.last > GAP || dir !== g.dir)
      g = this._g = { dir, kind: e.deltaMode !== 0 || a >= 50 ? 'click' : 'stream', unit: a, sum: 0, zoomed: false, at: 0, min: Infinity };
    g.last = now;
    let steps = 0;
    if(g.kind === 'click'){
      const k = a / g.unit, n = Math.round(k);
      if(n >= 1 && Math.abs(k - n) < 0.2 * n) steps = n;   // whole clicks (the browser sometimes merges two into one event)
      else { g.kind = 'stream'; g.min = a; }                 // uneven steps: a touchpad after all — it has had its level
    } else if(!g.zoomed){
      g.sum += a; if(g.sum >= 12) steps = 1;                 // the flick is clear
    } else {
      g.min = Math.min(g.min, a);                            // the tail fades; a new flick makes the steps grow again
      if(now - g.at > 280 && a >= 8 && a > g.min * 3) steps = 1;
    }
    if(!steps) return;
    g.zoomed = true; g.at = now; g.min = a;
    this._pt = map.mouseEventToContainerPoint(e);
    // while a zoom is under way (also just before its animation starts), more levels go on top of where it is heading
    const from = this._target != null ? this._target : map.getZoom();
    const target = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), from + dir * steps));
    if(target === from) return;
    this._target = target;
    if(!this._wired){ this._wired = true; map.on('zoomend', this._step, this); }
    this._step();
  };
  // one animation to the target; levels added meanwhile get the next one, straight after
  P._step = function(){
    const map = this._map, t = this._target;
    if(t == null || !map || map._animatingZoom) return;
    if(map.getZoom() === t || this._asked === t){ this._target = this._asked = null; return; }   // there (or held back by the map's limits)
    this._asked = t;
    if(map.options.scrollWheelZoom === 'center') map.setZoom(t); else map.setZoomAround(this._pt, t);
  };
})();
