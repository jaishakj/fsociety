export interface TypeGardenColors {
  red: string;
  blue: string;
  line: string;
  text: string;
  vein: string;
}

interface Segment {
  u0: number;
  u1: number;
  layer: number;
}

interface Thorn {
  u: number;
  s: number;
}

interface StemElement {
  t: "stem";
  id: number;
  pts: [number, number][];
  segs: Segment[];
  d0: number;
  dur: number;
  w: number;
  thorns: Thorn[];
}

interface LeafElement {
  t: "leaf";
  id: number;
  x: number;
  y: number;
  a: number;
  L: number;
  bend: number;
  layer: number;
  d0: number;
}

interface RoseElement {
  t: "rose";
  id: number;
  x: number;
  y: number;
  R: number;
  rot: number;
  ph1: number;
  ph2: number;
  turns: number;
  layer: number;
  d0: number;
}

type GardenElement = StemElement | LeafElement | RoseElement;

interface LetterNode {
  ch: string;
  id: number;
  birth: number;
  tb: number;
  ws: number;
  wi: number;
  prev: LetterNode | null;
  els: GardenElement[];
  endEls: GardenElement[] | null;
  tend?: StemElement[];
  cut?: number | null;
  dead?: number | null;
  x?: number;
  y?: number;
  tx?: number;
  ty?: number;
  tw?: number;
  line?: number;
  lean?: [number, number];
}

interface Fly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  st: "fly" | "sit" | "wander" | "leave";
  pid: number | null;
  hx: number;
  hy: number;
  t0: number;
  ph: number;
  sz: number;
  seed: number;
  ang: number;
  open?: number;
  ex?: number;
  ey?: number;
}

interface Perch {
  id: number;
  x: number;
  y: number;
  R: number;
}

interface DrawBackend {
  fill: (p: [number, number][], col: string) => void;
  stroke: (p: [number, number][], col: string, w: number) => void;
  rect: (x: number, y: number, w: number, h: number, col: string) => void;
  text: (ch: string, x: number, y: number, s: number, col: string) => void;
}

const FONT_STACK = '"Fraunces", Georgia, serif';

export const ROSE_NOIR_BG = "#171512";
export const ROSE_NOIR_COLORS: TypeGardenColors = {
  red: "#FF4D14",
  blue: "#D9D2C2",
  line: "#FFE7DB",
  text: "#F0EDE1",
  vein: "#171512",
};

export class TypeGardenEngine {
  private readonly cv: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly colors: TypeGardenColors;
  private readonly bg: string;
  private readonly boil = true;
  private readonly recoil = 20;
  private readonly density = 1;

  private letters: LetterNode[] = [];
  private uid = 1;
  private cache: Record<string, number> = {};
  private W = 0;
  private H = 0;
  private dpr = 1;
  private Sd = 0;
  private St = 0;
  private cx = 0;
  private cy = 0;
  private ctx_ = 0;
  private cty = 0;
  private wrapped = false;
  private t0 = performance.now();
  private lt = 0;
  private fl = 0;
  private lastKey = 0;
  private mx: number | null = null;
  private my: number | null = null;
  private fa: Record<number, [number, number]> = {};
  private flies: Fly[] = [];
  private perch: Perch[] = [];
  private cc: TypeGardenColors = ROSE_NOIR_COLORS;
  private nowRef = 0;

  constructor(canvas: HTMLCanvasElement, bg = ROSE_NOIR_BG, colors = ROSE_NOIR_COLORS) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.cv = canvas;
    this.g = ctx;
    this.bg = bg;
    this.colors = colors;
    this.resize();
  }

  public resetFontCache(): void {
    this.cache = {};
    this.layout(false);
  }

  public resize(): void {
    const r = this.cv.getBoundingClientRect();
    const d = window.devicePixelRatio || 1;
    if (!r.width || !r.height) return;
    this.W = r.width;
    this.H = r.height;
    this.dpr = d;
    this.cv.width = Math.round(r.width * d);
    this.cv.height = Math.round(r.height * d);
    this.layout(true);
  }

  public setPointer(x: number | null, y: number | null): void {
    this.mx = x;
    this.my = y;
  }

  public addChar(ch: string, now = performance.now()): void {
    this.lastKey = now;
    const active = this.letters.filter((l) => !l.dead);
    const last = active[active.length - 1];
    if (ch === " ") {
      if (last && last.ch !== " ") {
        last.cut = now;
        this.genEnd(last, now - last.birth);
      }
      this.letters.push({
        ch: " ",
        id: this.uid++,
        birth: now,
        tb: now,
        ws: 0,
        wi: 0,
        prev: null,
        els: [],
        endEls: null,
      });
      this.layout(false);
      return;
    }

    const same = Boolean(last && last.ch !== " ");
    const letter: LetterNode = {
      ch,
      id: this.uid++,
      birth: now,
      tb: now,
      ws: same && last ? last.ws : Math.floor(Math.random() * 1e9),
      wi: same && last ? last.wi + 1 : 0,
      prev: same && last ? last : null,
      els: [],
      endEls: null,
    };
    this.gen(letter);
    this.letters.push(letter);
    this.layout(false);
  }

  public witherLast(now = performance.now()): void {
    this.lastKey = now;
    const active = this.letters.filter((l) => !l.dead);
    const last = active[active.length - 1];
    if (!last) return;
    last.dead = now;
    const pv = active[active.length - 2];
    if (pv && pv.ch !== " ") {
      pv.cut = null;
      pv.endEls = null;
      pv.tb = now;
    }
    this.layout(false);
  }

  public clear(now = performance.now()): void {
    this.lastKey = now;
    this.letters = [];
    this.layout(false);
  }

  public spawnFly(cx: number, cy: number): void {
    if (!this.W || !this.H) return;
    if (this.flies.length >= 6) {
      const oldest = this.flies.find((f) => f.st !== "leave");
      if (oldest) this.flyOff(oldest);
    }
    const taken = new Set(this.flies.filter((f) => f.st !== "leave").map((f) => f.pid));
    let best: Perch | null = null;
    let bd = 1e9;
    for (const p of this.perch) {
      if (taken.has(p.id)) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    const left = cx < this.W / 2;
    const sz = Math.max(9, this.Sd * 0.09);
    this.flies.push({
      x: left ? -40 : this.W + 40,
      y: cy + (Math.random() - 0.5) * this.H * 0.4,
      vx: 0,
      vy: 0,
      st: best ? "fly" : "wander",
      pid: best ? best.id : null,
      hx: cx,
      hy: cy,
      t0: performance.now(),
      ph: Math.random() * 6,
      sz,
      seed: Math.random() * 100,
      ang: 0,
    });
  }

  public resetClock(): void {
    const now = performance.now();
    this.lt = now;
    this.fl = now;
  }

  public step(now = performance.now()): void {
    if (!this.W || !this.H) return;
    const dt = Math.min(64, now - (this.lt || now));
    this.lt = now;

    const k = 1 - Math.exp(-dt / 80);
    this.Sd += (this.St - this.Sd) * k;
    this.cx += (this.ctx_ - this.cx) * k;
    this.cy += (this.cty - this.cy) * k;
    for (const l of this.letters) {
      if (!l.dead && l.tx != null && l.ty != null) {
        l.x = (l.x ?? l.tx) + (l.tx - (l.x ?? l.tx)) * k;
        l.y = (l.y ?? l.ty) + (l.ty - (l.y ?? l.ty)) * k;
      }
    }
    this.letters = this.letters.filter((l) => !(l.dead && now - l.dead > 300));
    this.paint(now);
  }

  // ---------- math ----------
  private h(n: number): number {
    const x = Math.sin(n) * 43758.5453;
    return x - Math.floor(x);
  }

  private spr(t: number, k = 7, w = 16): number {
    if (t <= 0) return 0;
    return 1 - Math.exp(-t * k) * Math.cos(t * w);
  }

  private eo(t: number): number {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.pow(1 - t, 3);
  }

  private rng(seed: number): () => number {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private bez(a: [number, number], b: [number, number], c: [number, number], d: [number, number], n: number): [number, number][] {
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      pts.push([
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
      ]);
    }
    return pts;
  }

  private at(P: [number, number][], u: number): [[number, number], number] {
    const n = P.length;
    const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
    return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
  }

  private jit(id: number, f: number, amp: number): [number, number, number] {
    if (!amp) return [0, 0, 0];
    return [
      (this.h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
      (this.h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
      (this.h(id * 5.3 + f * 1.7) * 2 - 1) * 0.035,
    ];
  }

  private path(c: CanvasRenderingContext2D, p: [number, number][], closed: boolean): void {
    const n = p.length;
    if (n < 2) return;
    const m = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (closed) {
      const s = m(p[n - 1], p[0]);
      c.moveTo(s[0], s[1]);
      for (let i = 0; i < n; i++) {
        const q = m(p[i], p[(i + 1) % n]);
        c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
      }
      c.closePath();
    } else {
      c.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < n - 1; i++) {
        const q = m(p[i], p[i + 1]);
        c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
      }
      c.lineTo(p[n - 1][0], p[n - 1][1]);
    }
  }

  private backend(g: CanvasRenderingContext2D): DrawBackend {
    return {
      fill: (p, col) => {
        g.beginPath();
        this.path(g, p, true);
        g.fillStyle = col;
        g.fill();
      },
      stroke: (p, col, w) => {
        g.beginPath();
        this.path(g, p, false);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke();
      },
      rect: (x, y, w, h, col) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
      },
      text: (ch, x, y, S, col) => {
        g.font = `italic 600 ${S}px ${FONT_STACK}`;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillStyle = col;
        g.fillText(ch, x, y);
      },
    };
  }

  private vine(base: [number, number], dir: number, len: number, amp: number, waves: number, ph: number, bend: number, n = 40): [number, number][] {
    const P: [number, number][] = [[base[0], base[1]]];
    const step = len / n;
    let x = base[0];
    let y = base[1];
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      P.push([x, y]);
    }
    return P;
  }

  private curl(P: [number, number][], sign: number, rad: number): [number, number][] {
    const n = P.length;
    const e = P[n - 1];
    const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
    const c: [number, number] = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
    const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
    for (let i = 1; i <= 14; i++) {
      const u = i / 14;
      const t = a0 + sign * u * Math.PI * 1.6;
      const rr = rad * (1 - 0.5 * u);
      P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
    }
    return P;
  }

  private weave(r: () => number, startLayer: number): Segment[] {
    const cuts: number[] = [];
    const nc = 1 + Math.floor(r() * 3);
    for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
    cuts.sort((a, b) => a - b);
    const segs: Segment[] = [];
    let u0 = 0;
    let layer = startLayer;
    for (const c of cuts) {
      if (c <= u0) continue;
      segs.push({ u0, u1: c, layer });
      if (r() < 0.3) {
        const g = 0.02 + r() * 0.03;
        u0 = Math.min(0.98, c + g);
      } else {
        u0 = c;
      }
      layer = 1 - layer;
    }
    segs.push({ u0, u1: 1, layer });
    return segs;
  }

  private layerAt(segs: Segment[], u: number): number {
    for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
    return segs[segs.length - 1].layer;
  }

  // ---------- layout ----------
  private mw(ch: string): number {
    if (this.cache[ch] != null) return this.cache[ch];
    this.g.font = `italic 600 100px ${FONT_STACK}`;
    let w = this.g.measureText(ch).width / 100;
    if (ch === " ") w *= 1.4;
    this.cache[ch] = w;
    return w;
  }

  private layoutCore(A: LetterNode[], W: number, H: number, prevWrapped: boolean) {
    const maxW = W * 0.8;
    const S0 = H * 0.28;
    const LH = 2.1;
    const ws = A.map((l) => this.mw(l.ch));
    const words: { sp?: boolean; idx: number[] }[] = [];
    let cur: { sp?: boolean; idx: number[] } | null = null;
    A.forEach((l, i) => {
      if (l.ch === " ") {
        if (cur) {
          words.push(cur);
          cur = null;
        }
        words.push({ sp: true, idx: [i] });
      } else {
        if (!cur) cur = { idx: [] };
        cur.idx.push(i);
      }
    });
    if (cur) words.push(cur);

    const lineW = (li: number[], S: number) => {
      let e = li.length;
      while (e > 0 && A[li[e - 1]].ch === " ") e--;
      let w = 0;
      for (let k = 0; k < e; k++) w += ws[li[k]];
      return w * S;
    };
    const wrap = (S: number) => {
      const lines: number[][] = [[]];
      let lw = 0;
      for (const w of words) {
        const ww = w.idx.reduce((s, i) => s + ws[i], 0) * S;
        if (!w.sp && lw > 0 && lw + ww > maxW) {
          lines.push([]);
          lw = 0;
        }
        lines[lines.length - 1].push(...w.idx);
        lw += ww;
      }
      return lines;
    };

    let lines = [A.map((_, i) => i)];
    const unit = lineW(lines[0], 1);
    let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
    const multi = words.filter((w) => !w.sp).length > 1;
    let wrapped = multi && (S < H * 0.1 || (prevWrapped && S < H * 0.14));
    if (wrapped) {
      let lo = H * 0.03;
      let hi = H * 0.15;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        const ls = wrap(mid);
        const ok = ls.every((li) => lineW(li, mid) <= maxW) && ls.length * LH * mid <= H * 0.82;
        if (ok) lo = mid;
        else hi = mid;
      }
      S = lo;
      lines = wrap(S);
      if (lines.length < 2) wrapped = false;
    }

    const n = lines.length;
    const lh = LH * S;
    lines.forEach((li, k) => {
      let x = W / 2 - lineW(li, S) / 2;
      const y = H / 2 + (k - (n - 1) / 2) * lh + 0.33 * S;
      li.forEach((i) => {
        const l = A[i];
        const w = ws[i] * S;
        l.tx = x + w / 2;
        l.ty = y;
        l.tw = w;
        l.line = k;
        x += w;
      });
    });

    return { S, wrapped };
  }

  private layout(snap: boolean): void {
    if (!this.W || !this.H) return;
    const A = this.letters.filter((l) => !l.dead);
    const res = this.layoutCore(A, this.W, this.H, this.wrapped);
    this.wrapped = res.wrapped;
    A.forEach((l) => {
      if (l.x == null) {
        l.x = l.tx;
        l.y = l.ty;
      }
    });
    const S = res.S;
    const last = A[A.length - 1];
    this.St = S;
    this.ctx_ = last && last.tx != null && last.tw != null ? last.tx + last.tw / 2 + 0.07 * S : this.W / 2;
    this.cty = last && last.ty != null ? last.ty - 0.33 * S : this.H / 2;
    if (snap || !this.Sd) {
      this.Sd = S;
      this.cx = this.ctx_;
      this.cy = this.cty;
      A.forEach((l) => {
        l.x = l.tx;
        l.y = l.ty;
      });
    }
  }

  // ---------- growth ----------
  private wordParams(ws: number) {
    const r = this.rng(ws * 7 + 13);
    const dens = this.density;
    return {
      roseP: 0.3 + r() * 0.3,
      leafy: (0.6 + r() * 0.8) * dens,
      dens,
      lean: (r() - 0.5) * 0.6,
      big: 0.85 + r() * 0.45,
      curvy: 0.8 + r() * 0.6,
      bridgeP: Math.min(0.95, (0.45 + r() * 0.35) * dens),
      w: 0.5,
    };
  }

  private grow(
    r: () => number,
    E: GardenElement[],
    nid: () => number,
    p: ReturnType<TypeGardenEngine["wordParams"]>,
    o: {
      base?: [number, number];
      dir?: number;
      len?: number;
      pts?: [number, number][];
      d0: number;
      tip?: "rose" | "fan" | "leaf" | "curl" | null;
      depth?: number;
      layer0?: number;
    },
  ): [number, number][] {
    const tip = o.tip || (r() < p.roseP ? "rose" : r() < 0.45 ? "fan" : r() < 0.6 ? "leaf" : "curl");
    let P =
      o.pts ||
      this.vine(
        o.base ?? [0, 0],
        o.dir ?? -Math.PI / 2,
        o.len ?? 0.8,
        (0.35 + r() * 0.45) * p.curvy,
        1 + r() * 1.6,
        r() * 6.28,
        (r() - 0.5) * 1.2,
        40,
      );
    if (tip === "curl") P = this.curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
    const segs = this.weave(r, o.layer0 != null ? o.layer0 : r() < 0.5 ? 0 : 1);
    const dur = Math.max(320, (o.len || 0.8) * 620);
    const thorns: Thorn[] = [];
    const nt = Math.floor(r() * 2.5);
    for (let i = 0; i < nt; i++) thorns.push({ u: 0.15 + r() * 0.65, s: r() < 0.5 ? -1 : 1 });
    E.push({ t: "stem", id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns });

    const nl = Math.floor(r() * 2.8 * p.leafy);
    let sd = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < nl; i++) {
      const u = 0.25 + r() * 0.6;
      const [q, a] = this.at(P, u);
      sd = -sd;
      E.push({
        t: "leaf",
        id: nid(),
        x: q[0],
        y: q[1],
        a: a + sd * (0.55 + r() * 0.5),
        L: (0.14 + r() * 0.2) * (o.depth ? 0.8 : 1),
        bend: (r() - 0.5) * 1.2,
        layer: this.layerAt(segs, u),
        d0: o.d0 + dur * u,
      });
    }

    const [tp, ta] = this.at(P, 1);
    const td = o.d0 + dur * 0.8;
    const tl = this.layerAt(segs, 1);

    if (tip === "rose") {
      const R = (0.13 + r() * 0.15) * p.big * (o.depth ? 0.75 : 1);
      const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
      const layer = over ? (r() < 0.22 ? 1 : 0) : r() < 0.6 ? 1 : tl;
      E.push({
        t: "rose",
        id: nid(),
        x: tp[0],
        y: tp[1],
        R,
        rot: (r() - 0.5) * 1.0,
        ph1: r() * 6.28,
        ph2: r() * 6.28,
        turns: 1.8 + r() * 1,
        layer,
        d0: td,
      });
      if (r() < 0.2) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
        E.push({
          t: "rose",
          id: nid(),
          x: tp[0] + Math.cos(oo) * R * 1.4,
          y: tp[1] + Math.sin(oo) * R * 1.4,
          R: R * (0.6 + r() * 0.3),
          rot: (r() - 0.5) * 1.2,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r(),
          layer,
          d0: td + 120,
        });
      }
    } else if (tip === "fan") {
      const spread = 0.6 + r() * 0.3;
      for (let j = 0; j < 2; j++) {
        E.push({
          t: "leaf",
          id: nid(),
          x: tp[0],
          y: tp[1],
          a: ta + (j - 0.5) * spread,
          L: 0.2 + r() * 0.2,
          bend: (j - 0.5) * 0.8,
          layer: tl,
          d0: td + j * 60,
        });
      }
    } else if (tip === "leaf") {
      E.push({
        t: "leaf",
        id: nid(),
        x: tp[0],
        y: tp[1],
        a: ta + (r() - 0.5) * 0.3,
        L: 0.16 + r() * 0.16,
        bend: r() - 0.5,
        layer: tl,
        d0: td,
      });
    }

    if (!o.depth && r() < 0.3) {
      const u = 0.35 + r() * 0.35;
      const [q, a] = this.at(P, u);
      this.grow(r, E, nid, p, {
        base: q,
        dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
        len: (o.len || 0.8) * (0.35 + r() * 0.2),
        d0: o.d0 + dur * u,
        depth: 1,
        layer0: this.layerAt(segs, u),
      });
    }
    return P;
  }

  private gen(l: LetterNode): void {
    const r = this.rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(Math.random() * 1e6));
    const p = this.wordParams(l.ws);
    const E: GardenElement[] = [];
    let k0 = 0;
    const nid = () => l.id * 100 + k0++;
    const w = this.mw(l.ch);
    const inX = () => (r() - 0.5) * w * 0.7;
    p.w = w;

    const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0);
    for (let i = 0; i < nUp; i++) {
      this.grow(r, E, nid, p, {
        base: [inX(), -r() * 0.3],
        dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7,
        len: 0.6 + r() * 0.5,
        d0: 40 + i * 130,
        tip: l.wi === 0 && i === 0 ? "rose" : null,
      });
    }
    if (r() < 0.4 * p.dens) {
      this.grow(r, E, nid, p, {
        base: [inX(), -0.1 - r() * 0.35],
        dir: Math.PI / 2 + (r() - 0.5) * 0.8,
        len: 0.35 + r() * 0.35,
        d0: 160,
      });
    }
    if (l.prev && r() < p.bridgeP) {
      const px = -(this.mw(l.prev.ch) + w) / 2;
      const a: [number, number] = [inX(), -0.05 - r() * 0.55];
      const b: [number, number] = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
      const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4);
      const dx = b[0] - a[0];
      let P = this.bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40);
      if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
      this.grow(r, E, nid, p, {
        pts: P,
        len: Math.abs(dx) + Math.abs(bulge),
        d0: 90,
        tip: r() < 0.5 ? "curl" : r() < 0.5 ? "leaf" : "rose",
      });
    }
    if (l.wi === 0) {
      this.grow(r, E, nid, p, {
        base: [-w * 0.3, -0.15 - r() * 0.4],
        dir: Math.PI + (r() - 0.5) * 1.2,
        len: 0.45 + r() * 0.3,
        d0: 120,
        tip: "curl",
      });
    }
    l.els = E;
    l.endEls = null;

    const T: GardenElement[] = [];
    const tr = this.rng(l.id * 977 + Math.floor(Math.random() * 1e6));
    this.grow(tr, T, () => l.id * 100 + 90 + T.length, p, {
      base: [w * 0.25, -0.1 - tr() * 0.45],
      dir: (tr() - 0.5) * 1.4,
      len: 0.45 + tr() * 0.25,
      d0: 0,
      tip: "curl",
      depth: 1,
    });
    l.tend = T.filter((e): e is StemElement => e.t === "stem").slice(0, 1);
  }

  private genEnd(l: LetterNode, rel: number): void {
    const r = this.rng(l.ws + l.wi * 31 + Math.floor(Math.random() * 1e6));
    const p = this.wordParams(l.ws);
    const E: GardenElement[] = [];
    let k0 = 50;
    const nid = () => l.id * 100 + k0++;
    const w = this.mw(l.ch);
    const n = 1 + Math.floor(r() * 2.5);
    p.w = w;
    for (let i = 0; i < n; i++) {
      const dir = -Math.PI / 2 + 0.6 + (i - (n - 1) / 2) * 0.9 + (r() - 0.5) * 0.4;
      this.grow(r, E, nid, p, {
        base: [(r() - 0.2) * w * 0.6, -r() * 0.5],
        dir,
        len: 0.4 + r() * 0.45,
        d0: rel + 40 + i * 90,
        depth: 1,
        tip: i === 0 || r() < 0.5 ? "rose" : "fan",
      });
    }
    l.endEls = E;
  }

  // ---------- drawing ----------
  private strokeRange(B: DrawBackend, P: [number, number][], a: number, b: number, col: string, w: number): void {
    const n = P.length - 1;
    const ia = a * n;
    const ib = b * n;
    const lerp = (t: number): [number, number] => {
      const i = Math.min(n - 1, Math.floor(t));
      const f = t - i;
      return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
    };
    const pts: [number, number][] = [lerp(ia)];
    for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
    pts.push(lerp(ib));
    if (pts.length >= 2) B.stroke(pts, col, w);
  }

  private thorn(B: DrawBackend, P: [number, number][], u: number, s: number, S: number): void {
    const [p, a] = this.at(P, u);
    const d = a + s * 2.3;
    const L = S * 0.045;
    B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], this.cc.blue, S * 0.022);
  }

  private leaf(B: DrawBackend, bx: number, by: number, a: number, L: number, bend: number): void {
    if (L < 0.5) return;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const py = ca;
    const ax = (u: number): [number, number] => {
      const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
      return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
    };
    const hw = (u: number) => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
    const N = 12;
    const s1: [number, number][] = [];
    const s2: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const c = ax(u);
      const w = hw(u);
      s1.push([c[0] + px * w, c[1] + py * w]);
      s2.push([c[0] - px * w, c[1] - py * w]);
    }
    const tip = ax(1);
    const base = ax(0);
    B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], this.cc.blue);
    if (L > 6) {
      const v: [number, number][] = [];
      for (let i = 0; i <= 8; i++) v.push(ax(0.08 + (0.72 * i) / 8));
      B.stroke(v, this.cc.vein, Math.max(0.8, L * 0.03));
    }
  }

  private rose(
    B: DrawBackend,
    cx: number,
    cy: number,
    R: number,
    rot: number,
    e: { ph1: number; ph2: number; turns: number },
    a: number,
    tl: [number, number] | null,
  ): void {
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const tm = tl ? Math.hypot(tl[0], tl[1]) : 0;
    const ux = tm && tl ? tl[0] / tm : 0;
    const uy = tm && tl ? tl[1] / tm : 0;
    const sq = -0.28 * tm;
    const T = (x: number, y: number, z = 0): [number, number] => {
      let dx = x * cr - y * sr;
      let dy = x * sr + y * cr;
      if (tm && tl) {
        const k = (dx * ux + dy * uy) * sq;
        dx += k * ux + tl[0] * R * z;
        dy += k * uy + tl[1] * R * z;
      }
      return [cx + dx, cy + dy];
    };
    const P: [number, number, number, number, number, number, number][] = [
      [0, -0.36, 0.56, 0.54, 0, 0, 0],
      [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
      [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
      [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
      [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
      [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0],
    ];
    const ax0 = 0;
    const ay0 = 0.5;
    const lw = Math.max(0.8, R * 0.045);
    const st = 85;
    P.forEach((q, i) => {
      const s = this.spr((a - i * st) / 1000, 8, 14);
      if (s <= 0.001) return;
      const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
      const ang = q[4] + open;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pt = (th: number): [number, number] => {
        const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
        const lx = Math.cos(th) * q[2] * rr;
        const ly = Math.sin(th) * q[3] * rr;
        const px = q[0] + lx * ca - ly * sa;
        const py = q[1] + lx * sa + ly * ca;
        return T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]);
      };
      const pts: [number, number][] = [];
      for (let k = 0; k < 26; k++) pts.push(pt((k / 26) * Math.PI * 2));
      B.fill(pts, this.cc.red);
      if (q[6] && R >= 12 && s > 0.4) {
        const arc: [number, number][] = [];
        for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + (0.64 * k) / 14)));
        this.strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), this.cc.line, lw * 0.8);
      }
    });
    const fr = this.eo((a - P.length * st - 80) / 520);
    if (fr > 0 && R > 3) {
      const sp: [number, number][] = [];
      const scl: [number, number][] = [];
      const turns = R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns;
      for (let i = 0; i <= 70; i++) {
        const u = i / 70;
        const th = e.ph1 + u * turns * Math.PI * 2;
        const rr = R * (0.08 + 0.57 * u);
        sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
      }
      this.strokeRange(B, sp, 0, fr, this.cc.line, lw);
      if (R >= 14) {
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
        }
        this.strokeRange(B, scl, 0, fr, this.cc.line, lw);
      }
    }
  }

  private faceTurn(e: RoseElement, x: number, y: number): [number, number] {
    let wx = 0;
    let wy = 0;
    if (this.mx != null && this.my != null) {
      const dx = this.mx - x;
      const dy = this.my - y;
      const d = Math.hypot(dx, dy);
      const reach = 300;
      if (d < reach && d > 0.001) {
        const w = 1 - d / reach;
        const s = w * w * (3 - 2 * w) * Math.min(1, d / 40);
        wx = (dx / d) * s;
        wy = (dy / d) * s;
      }
    }
    const c = this.fa[e.id] || [0, 0];
    c[0] += (wx - c[0]) * 0.09;
    c[1] += (wy - c[1]) * 0.09;
    this.fa[e.id] = c;
    return c;
  }

  private flyOff(f: Fly): void {
    f.st = "leave";
    f.pid = null;
    f.ex = f.x < this.W / 2 ? -80 : this.W + 80;
    f.ey = f.y - this.H * 0.3;
  }

  private drawFlies(B: DrawBackend, now: number): void {
    const dt = Math.min(48, now - (this.fl || now));
    this.fl = now;
    const byId: Record<number, Perch> = {};
    for (const p of this.perch) byId[p.id] = p;

    this.flies = this.flies.filter((f) => {
      const t = (now - f.t0) / 1000;
      let tx = f.hx;
      let ty = f.hy;
      if (f.st === "sit" || f.st === "fly") {
        const p = f.pid != null ? byId[f.pid] : undefined;
        if (!p) {
          this.flyOff(f);
        } else {
          tx = p.x + p.R * 0.05;
          ty = p.y - p.R * 0.55;
        }
      }
      if (f.st === "wander") {
        tx = f.hx + Math.sin(t * 1.3 + f.seed) * 70;
        ty = f.hy + Math.sin(t * 2.1 + f.seed) * 40;
        if (t > 3.5) this.flyOff(f);
      }
      if (f.st === "leave") {
        tx = f.ex ?? this.W + 80;
        ty = f.ey ?? -80;
      }
      if (f.st === "sit") {
        f.x += (tx - f.x) * 0.35;
        f.y += (ty - f.y) * 0.35;
        f.ang *= 0.85;
        f.ph += dt * 0.004;
        const burst = Math.sin((now / 1000) * 0.9 + f.seed) > 0.75;
        f.open = burst ? 0.2 + 0.8 * Math.abs(Math.cos((now / 1000) * 9 + f.seed)) : 0.25 + 0.15 * Math.sin(f.ph);
      } else {
        const dx = tx - f.x;
        const dy = ty - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = f.st === "leave" ? 0.42 : Math.min(0.34, 0.06 + d * 0.0016);
        const flut = Math.sin(t * 7 + f.seed) * 0.12;
        const wob = Math.cos(t * 4.3 + f.seed) * 0.1;
        const ax = (dx / d) * sp + wob - f.vx;
        const ay = (dy / d) * sp + flut - f.vy;
        f.vx += (ax * 0.06 * dt) / 16;
        f.vy += (ay * 0.06 * dt) / 16;
        f.x += f.vx * dt;
        f.y += f.vy * dt + Math.sin(t * 13 + f.seed) * 0.6;
        f.ang += (Math.max(-0.5, Math.min(0.5, f.vx * 1.4)) - f.ang) * 0.1;
        f.open = Math.abs(Math.cos(t * 17 + f.seed));
        if (f.st === "fly" && d < 5) {
          f.st = "sit";
          f.ph = 0;
        }
        if (f.st === "leave" && (f.x < -60 || f.x > this.W + 60 || f.y < -60)) return false;
      }
      this.butterfly(B, f.x, f.y, f.sz, f.ang, f.open ?? 0.5);
      return true;
    });
  }

  private butterfly(B: DrawBackend, x: number, y: number, s: number, ang: number, o: number): void {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const T = (px: number, py: number): [number, number] => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
    const wing = (cx: number, cy: number, rx: number, ry: number, a: number, side: number): [number, number][] => {
      const pts: [number, number][] = [];
      const c = Math.cos(a);
      const sn = Math.sin(a);
      for (let k = 0; k < 22; k++) {
        const th = (k / 22) * Math.PI * 2;
        const r = 1 + 0.08 * Math.sin(th * 3);
        const lx = Math.cos(th) * rx * r;
        const ly = Math.sin(th) * ry * r;
        pts.push(T(side * (cx + lx * c - ly * sn) * (0.12 + 0.88 * o), cy + lx * sn + ly * c));
      }
      return pts;
    };
    for (const sd of [-1, 1]) {
      B.fill(wing(0.46, 0.28, 0.36, 0.3, 0.5 * sd * sd, sd), this.colors.text);
      B.fill(wing(0.55, -0.32, 0.55, 0.36, -0.55, sd), this.colors.text);
      if (o > 0.35) B.fill(wing(0.66, -0.4, 0.13, 0.11, 0, sd), this.colors.red);
    }
    const body: [number, number][] = [];
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * Math.PI * 2;
      body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48));
    }
    B.fill(body, this.colors.blue);
    const lw = Math.max(0.8, s * 0.05);
    B.stroke([T(0, -0.42), T(-0.14, -0.72), T(-0.24, -0.86)], this.colors.blue, lw);
    B.stroke([T(0, -0.42), T(0.14, -0.72), T(0.24, -0.86)], this.colors.blue, lw);
  }

  private paint(now: number): void {
    const g = this.g;
    const d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = this.bg;
    g.fillRect(0, 0, this.W, this.H);

    const B = this.backend(g);
    this.renderScene(B, now);
    this.drawFlies(B, now);

    const S = this.Sd;
    const on = now - this.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
    const hf = this.eo((now - this.t0) / 600);
    if (on && hf > 0) {
      const h = 0.8 * S * hf;
      const w = Math.max(2, S * 0.03);
      B.rect(this.cx - w / 2, this.cy - h / 2, w, h, this.colors.text);
    }
  }

  private renderScene(B: DrawBackend, now: number): void {
    const S = this.Sd;
    const L = this.letters;
    const act = L.filter((l) => !l.dead);
    this.cc = this.colors;
    this.nowRef = now;
    this.perch = [];

    for (const l of L) {
      let tx = 0;
      let ty = 0;
      if (!l.dead && l.ch !== " " && this.mx != null && this.my != null && l.x != null && l.y != null) {
        const dx = this.mx - l.x;
        const dy = this.my - (l.y - S * 0.6);
        const dist = Math.hypot(dx, dy);
        const reach = Math.max(260, S * 3.2);
        if (dist < reach && dist > 1) {
          const w = 1 - dist / reach;
          const s = w * w * (3 - 2 * w);
          tx = (dx / dist) * s;
          ty = (dy / dist) * s;
        }
      }
      const c = l.lean || (l.lean = [0, 0]);
      c[0] += (tx - c[0]) * 0.07;
      c[1] += (ty - c[1]) * 0.07;
    }

    const f = this.boil ? Math.floor(now / 120) : 0;
    const amp = this.boil ? Math.max(0.8, S * 0.01) : 0;
    const kd = (l: LetterNode) => (l.dead ? 1 - this.eo((now - l.dead) / 260) : 1);

    const draw = (layer: number) => {
      for (const l of L) {
        if (l.ch === " " || !l.els) continue;
        const age = now - l.birth;
        const kk = kd(l);
        const each = (e: GardenElement) => {
          if (e.t === "stem") this.drawStem(B, e, l, age, kk, f, amp, layer);
          else if (e.layer === layer) this.drawEl(B, e, l, age, kk, f, amp);
        };
        l.els.forEach(each);
        if (l.endEls) l.endEls.forEach(each);
        const i = act.indexOf(l);
        const nx = i >= 0 ? act[i + 1] : null;
        if (l.tend && (l.dead || !nx || nx.ch === " ")) {
          let fr = this.eo((now - l.tb - 150) / 450);
          if (l.cut != null) fr *= 1 - this.eo((now - l.cut) / 150) * Math.min(0.85, this.recoil / (0.6 * S));
          for (const e of l.tend) this.drawStem(B, e, l, age, kk, f, amp, layer, fr * kk);
        }
      }
    };

    draw(0);
    for (const l of L) {
      if (l.ch !== " " && !l.dead && l.x != null && l.y != null) {
        B.text(l.ch, l.x, l.y, S, this.colors.text);
      }
    }
    draw(1);
  }

  private wpt(l: LetterNode, x: number, y: number): [number, number] {
    const S = this.Sd;
    const ly = l.y ?? 0;
    const t = (this.nowRef - l.birth) / 1000;
    if (t > 0 && t < 2.5) {
      const hh = Math.max(0, (ly - y) / S);
      const dmp = Math.exp(-t * 3.2);
      const dir = l.id % 2 ? 1 : -1;
      x += S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
      y += S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
    }
    if (l.lean) {
      const hh = Math.min(2.5, Math.max(0, (ly - y) / S));
      const f = hh * hh * 0.5 + hh * 0.5;
      x += l.lean[0] * S * 0.1 * f;
      y += l.lean[1] * S * 0.05 * f;
    }
    return [x, y];
  }

  private drawStem(
    B: DrawBackend,
    e: StemElement,
    l: LetterNode,
    age: number,
    kk: number,
    f: number,
    amp: number,
    layer: number,
    frO?: number,
  ): void {
    const S = this.Sd;
    const fr = frO != null ? frO : this.eo((age - e.d0) / e.dur) * kk;
    if (fr <= 0) return;
    const j = this.jit(e.id, f, amp);
    const lx = l.x ?? 0;
    const ly = l.y ?? 0;
    const P = e.pts.map((p) => this.wpt(l, lx + p[0] * S + j[0], ly + p[1] * S + j[1]));
    for (const sg of e.segs) {
      if (sg.layer !== layer) continue;
      const b = Math.min(sg.u1, fr);
      if (b <= sg.u0) continue;
      this.strokeRange(B, P, sg.u0, b, this.colors.blue, S * 0.022 * (e.w || 1));
    }
    for (const th of e.thorns) {
      if (fr > th.u && this.layerAt(e.segs, th.u) === layer) this.thorn(B, P, th.u, th.s, S);
    }
  }

  private drawEl(
    B: DrawBackend,
    e: LeafElement | RoseElement,
    l: LetterNode,
    age: number,
    kk: number,
    f: number,
    amp: number,
  ): void {
    const S = this.Sd;
    const j = this.jit(e.id, f, amp);
    const lx = l.x ?? 0;
    const ly = l.y ?? 0;
    const wx = (x: number, y: number) => this.wpt(l, lx + x * S + j[0], ly + y * S + j[1]);

    if (e.t === "leaf") {
      const sc = this.spr((age - e.d0) / 1000, 7, 15) * kk;
      if (sc <= 0) return;
      const p = wx(e.x, e.y);
      this.leaf(B, p[0], p[1], e.a + j[2], e.L * S * sc, e.bend);
    } else if (e.t === "rose") {
      const a = age - e.d0;
      if (a < 0 || kk <= 0.001) return;
      const p = wx(e.x, e.y);
      const tl = this.faceTurn(e, p[0], p[1]);
      if (!l.dead && a > 700) this.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
      this.rose(B, p[0], p[1], e.R * S * kk, e.rot + j[2] + tl[0] * 0.22, e, a, tl);
    }
  }
}
