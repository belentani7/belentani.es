/**
 * BELENTANI · GALÁCTICA — engine/input.js
 * Entrada unificada: ratón, táctil (drag + pinch) y teclado.
 * Todos los gestos son relativos y locales: no se envía nada a ningún servidor.
 */

export class InputBus {
  constructor(canvas) {
    this.canvas = canvas;
    this.handlers = new Map();
    this.pointerDown = false;
    this._pointers = new Map();
    this._pinchDist = 0;
    this.keys = new Set();
    this._on = [];
    this._bind();
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(fn);
    return () => this.handlers.get(type)?.delete(fn);
  }

  emit(type, payload) {
    const set = this.handlers.get(type);
    if (set) set.forEach((fn) => fn(payload));
  }

  _bind() {
    const c = this.canvas;

    this._on.push([c, 'pointerdown', (e) => {
      c.setPointerCapture?.(e.pointerId);
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.pointerDown = true;
      if (this._pointers.size === 2) {
        const pts = [...this._pointers.values()];
        this._pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
      this.emit('down', { x: e.clientX, y: e.clientY });
    }]);

    this._on.push([c, 'pointermove', (e) => {
      const prev = this._pointers.get(e.pointerId);
      this.emit('move', { x: e.clientX, y: e.clientY });
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pointers.size === 1) {
        this.emit('drag', { dx, dy, x: e.clientX, y: e.clientY });
      } else if (this._pointers.size === 2) {
        const pts = [...this._pointers.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this._pinchDist > 0 && d > 0) this.emit('pinch', { scale: d / this._pinchDist });
        this._pinchDist = d;
      }
    }]);

    const release = (e) => {
      this._pointers.delete(e.pointerId);
      if (this._pointers.size === 0) this.pointerDown = false;
      this._pinchDist = 0;
      this.emit('up', { x: e.clientX, y: e.clientY });
    };
    this._on.push([c, 'pointerup', release]);
    this._on.push([c, 'pointercancel', release]);

    this._on.push([c, 'wheel', (e) => {
      e.preventDefault();
      this.emit('zoom', { delta: e.deltaY });
    }, { passive: false }]);

    this._on.push([c, 'click', (e) => this.emit('tap', { x: e.clientX, y: e.clientY })]);

    this._on.push([window, 'keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName || '')) return;
      this.keys.add(e.key.toLowerCase());
      this.emit('key', { key: e.key.toLowerCase(), down: true, event: e });
    }]);

    this._on.push([window, 'keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
      this.emit('key', { key: e.key.toLowerCase(), down: false, event: e });
    }]);
  }

  dispose() {
    this._on.forEach(([el, type, fn, opts]) => el.removeEventListener(type, fn, opts));
    this._on.length = 0;
    this.handlers.clear();
  }
}
