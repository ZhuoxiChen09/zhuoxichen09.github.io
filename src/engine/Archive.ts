import { nextFrame, cancelFrame } from '../stage/clock';
import {
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  SRGBColorSpace,
  Scene,
  type Texture,
  TextureLoader,
  Vector2,
  Vector3,
  VideoTexture,
  WebGLRenderer,
} from 'three';
import { specimens } from '../content';
import { drawCover } from '../lib/covers';

export type Mode = 'shelf' | 'opening' | 'detail' | 'closing';
export type Hover = 'none' | 'open' | 'pick';
export interface Events {
  choose: (i: number) => void;
  index: (i: number, dir: number) => void;
  hover: (kind: Hover, i: number) => void;
  mode: (mode: Mode, i: number) => void;
}
const S = 1,
  T = 0.156,
  GAP = 0.034,
  GAP_FRONT = 0.1;
const RING = 3.6;
const PULL = 0.34;
const SPREAD_R = 0.9,
  SPREAD_L = 0.6,
  SHIFT_ACTIVE = 0.5;
const DIVE_AT = 1.15;
const DIVE_LEN = 1.0;
const CLOSE_END = 1.75;
const FOV = 26,
  ELEV = MathUtils.degToRad(9);
const N = specimens.length;
const mod = (n: number) => ((n % N) + N) % N;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);
const inOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export class Archive {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.01, 60);
  private boxes: Mesh<BoxGeometry, MeshStandardMaterial[]>[] =
    [];
  private geometry = new BoxGeometry(S, S, T);
  private maps: Texture[] = [];
  private videos: {
    index: number;
    video: HTMLVideoElement;
    face: MeshStandardMaterial;
    poster: Texture;
    texture: VideoTexture;
  }[] = [];
  private pendingOpen: number | null = null;
  private ray = new Raycaster();
  private resizeObserver: ResizeObserver;
  private observer: IntersectionObserver;
  private abort = new AbortController();
  private reduce = matchMedia('(prefers-reduced-motion: reduce)');
  private raf = 0;
  private last = 0;
  private began = 0;
  private c: number;
  private target: number;
  private shown: number;
  private active: number;
  private down: { x: number; target: number; moved: boolean } | null = null;
  private hover = -1;

  private visible = true;
  private disposed = false;
  mode: Mode = 'shelf';
  constructor(
    private canvas: HTMLCanvasElement,
    private events: Events,
    index = 0
  ) {
    this.c = this.target = this.shown = this.active = index;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setClearColor(0, 0);
    const key = new DirectionalLight(0xffffff, 2.1);
    key.position.set(-3, 6, 5);
    this.scene.add(key, new HemisphereLight(0xffffff, 0xbdbda5, 2.1));
    for (const [i, item] of specimens.entries()) {
      const cover = document.createElement('canvas');
      drawCover(cover, item);
      const front = this.texture(cover);
      const spine = document.createElement('canvas');
      spine.width = 128;
      spine.height = 820;
      const ctx = spine.getContext('2d')!;
      ctx.fillStyle = item.color[0];
      ctx.fillRect(0, 0, 128, 820);
      ctx.translate(64, 790);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = item.color[1];
      ctx.font = '48px "Newsreader Variable"';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.title, 0, 0, 746);
      const edge = new MeshStandardMaterial({
        color: 0x175236,
        roughness: 0.62,
      });
      const side = new MeshStandardMaterial({ map: this.texture(spine) });
      const face = new MeshStandardMaterial({
        map: front,
        roughness: 0.56,
      });
      const box = new Mesh(this.geometry, [
        side,
        side,
        edge,
        edge,
        face,
        edge,
      ]);
      box.name = item.slug;
      box.userData.index = i;
      box.userData.lift = 0;
      box.renderOrder = 2;
      this.boxes.push(box);
      this.scene.add(box);
      const base = '/media/' + item.media;
      if (__MEDIA__.includes(base + '.webp')) {
        const tex = new TextureLoader().load(base + '.webp', () => {
          if (this.disposed) return;
          const clip = this.videos.find((c) => c.index === i);
          if (clip) clip.poster = tex;
          if (face.map === front) face.map = tex;
        });
        tex.colorSpace = SRGBColorSpace;
        this.maps.push(tex);
      }
      if (__MEDIA__.includes(base + '.mp4')) {
        const video = document.createElement('video');
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'none';
        video.src = base + '.mp4';
        const map = new VideoTexture(video);
        map.colorSpace = SRGBColorSpace;
        const clip = {
          index: i,
          video,
          face,
          poster: front as Texture,
          texture: map,
        };
        this.videos.push(clip);
        video.addEventListener(
          'playing',
          () => {
            if (i === mod(this.shown) && this.visible && !document.hidden)
              face.map = map;
          },
          { signal: this.abort.signal }
        );
        this.maps.push(map);
      }
    }
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(canvas);
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.sync();
    });
    this.observer.observe(canvas);
    const opts = { signal: this.abort.signal };
    canvas.addEventListener('pointerdown', this.onDown, opts);
    canvas.addEventListener('pointermove', this.onMove, opts);
    canvas.addEventListener('pointerup', this.onUp, opts);
    canvas.addEventListener(
      'pointercancel',
      () => {
        this.down = null;
      },
      opts
    );
    canvas.addEventListener('pointerleave', () => this.setHover(-1), opts);

    this.reduce.addEventListener('change', this.sync, opts);
    document.addEventListener('visibilitychange', this.sync, opts);
    this.resize();
    this.sync();
  }
  private texture(canvas: HTMLCanvasElement) {
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.maps.push(map);
    return map;
  }
  private resize = () => {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const fraction =
      w / h < 0.9
        ? Math.min(0.34, (0.62 * w) / h)
        : Math.min(0.42, (0.34 * w) / h);
    const distance =
      S / (fraction * 2 * Math.tan(MathUtils.degToRad(FOV / 2)));
    this.camera.position.set(
      0,
      S / 2 + Math.sin(ELEV) * distance,
      PULL + Math.cos(ELEV) * distance
    );
    this.camera.lookAt(0, S / 2 - (0.075 * S) / fraction, PULL);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  };
  step(n: number) {
    if (this.mode === 'shelf') this.target = Math.round(this.target) + n;
  }
  openAt(i: number) {
    this.select(i);
    if (mod(this.shown) === i) this.open();
    else this.pendingOpen = i;
  }
  select(i: number) {
    if (this.mode !== 'shelf') return;
    if (this.pendingOpen !== i) this.pendingOpen = null;
    let d = mod(i - mod(Math.round(this.target)));
    if (d > N / 2) d -= N;
    this.step(d);
  }
  private enter(mode: Mode) {
    this.mode = mode;
    this.began = performance.now();
    this.events.mode(mode, mod(this.active));
  }
  open() {
    if (this.mode !== 'shelf') return;
    this.pendingOpen = null;
    this.active = this.c = this.target = this.shown;
    this.setHover(-1);
    this.enter(this.reduce.matches ? 'detail' : 'opening');
    this.sync();
  }
  close() {
    if (this.mode !== 'detail') return;
    this.enter(this.reduce.matches ? 'shelf' : 'closing');
    this.sync();
  }
  private sync = () => {
    if (this.reduce.matches && this.mode === 'opening') this.enter('detail');
    if (this.reduce.matches && this.mode === 'closing') this.enter('shelf');
    const running =
      !document.hidden &&
      (this.visible || this.mode === 'closing' || this.mode === 'opening') &&
      this.mode !== 'detail';
    for (const clip of this.videos) {
      if (
        running &&
        this.visible &&
        clip.index === mod(this.shown) &&
        !this.reduce.matches
      ) {
        void clip.video.play().catch(() => {});
      } else {
        clip.video.pause();
        clip.face.map = clip.poster;
      }
    }
    if (running && !this.raf) {
      this.last = performance.now();
      this.raf = nextFrame(this.frame);
    }
    if (!running && this.raf) {
      cancelFrame(this.raf);
      this.raf = 0;
    }
  };
  private pick(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      new Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2
      ),
      this.camera
    );
    return (
      this.ray.intersectObjects(this.boxes, false)[0]?.object.userData.index ??
      -1
    );
  }
  private setHover(i: number) {
    if (this.hover === i) return;
    this.hover = i;
    this.events.hover(
      i < 0 ? 'none' : i === mod(this.shown) ? 'open' : 'pick',
      i
    );
  }
  private onDown = (e: PointerEvent) => {
    if (this.mode !== 'shelf' || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    this.down = {
      x: e.clientX,
      target: mod(Math.round(this.target)),
      moved: false,
    };
    if (e.isTrusted) this.canvas.setPointerCapture(e.pointerId);
  };
  private onMove = (e: PointerEvent) => {
    if (this.mode !== 'shelf') return;
    if (this.down) {
      const dx = e.clientX - this.down.x;
      if (Math.abs(dx) > 5) this.down.moved = true;
      if (this.down.moved) {
        const i = Math.round(
          this.down.target - dx / Math.max(38, this.canvas.clientHeight * 0.084)
        );
        this.events.choose(Math.max(0, Math.min(N - 1, i)));
        this.setHover(-1);
        return;
      }
    }
    this.setHover(this.pick(e));
  };
  private onUp = (e: PointerEvent) => {
    const drag = this.down;
    this.down = null;
    if (!drag || this.mode !== 'shelf') return;
    if (drag.moved) {
      this.target = Math.round(this.target);
      return;
    }
    const i = this.pick(e);
    if (i === mod(this.shown)) this.open();
    else if (i >= 0) this.events.choose(i);
  };
  private frame = (now: number) => {
    this.raf = nextFrame(this.frame);
    const dt = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const ease = 1 - Math.exp(-dt * 12);
    this.c += (this.target - this.c) * (this.reduce.matches ? 1 : ease);
    const next = Math.round(this.c);
    if (next !== this.shown) {
      const dir = Math.sign(next - this.shown);
      this.shown = next;
      this.events.index(mod(next), dir);
      if (this.pendingOpen === mod(next)) this.open();
      this.sync();
      this.setHover(-1);
    }
    const t = (now - this.began) / 1000;
    const closing = this.mode === 'closing',
      opening = this.mode === 'opening';
    const spread = opening
      ? inOut(seg(t, 0, 0.6))
      : closing
        ? 1 - inOut(seg(t, 1.15, CLOSE_END))
        : 0;
    const dive = opening
      ? inOut(seg(t, DIVE_AT, DIVE_AT + DIVE_LEN))
      : closing
        ? 1 - inOut(seg(t, 0.35, 1.15))
        : 0;
    this.layout(ease, spread, dive);
    this.renderer.render(this.scene, this.camera);
    // Open the paper surface beneath the canvas from the centre of the approaching cover.
    const stage = this.canvas.parentElement!;
    stage.style.setProperty(
      '--aperture',
      Math.max(0, (dive - 0.58) / 0.42) * 120 + 'vmax'
    );
    if (opening && t >= DIVE_AT + DIVE_LEN) {
      this.enter('detail');
      this.sync();
    }
    if (closing && t >= CLOSE_END) {
      this.enter('shelf');
      this.sync();
    }
  };
  private layout(ease: number, spread: number, dive: number) {
    // Sable's successive half-widths keep adjacent spines tangent as the front rotates.
    const b = Math.floor(this.c),
      f = this.c - b,
      z = 2;
    const turns: number[] = [],
      widths: number[] = [],
      front: number[] = [],
      arc: number[] = [];
    for (let i = 0; i < N; i++) {
      const e = smooth(clamp01(Math.abs(b + i - z - this.c)));
      turns[i] =
        e *
        Math.min(
          Math.PI / 2,
          0.96 + Math.max(0, Math.abs(b + i - z - this.c) - 1) * 0.61
        );
      front[i] = 1 - e;
      widths[i] = S * Math.cos(turns[i]) + T * Math.sin(turns[i]);
    }
    const gap = (a: number, b: number) =>
      GAP + (GAP_FRONT - GAP) * Math.max(front[a], front[b]);
    arc[z] = 0;
    for (let i = z + 1; i < N; i++)
      arc[i] = arc[i - 1] + widths[i - 1] / 2 + gap(i - 1, i) + widths[i] / 2;
    for (let i = z - 1; i >= 0; i--)
      arc[i] = arc[i + 1] - widths[i + 1] / 2 - gap(i, i + 1) - widths[i] / 2;
    const shift = f * arc[z + 1];
    for (let i = 0; i < N; i++) {
      const v = b + i - z,
        index = mod(v),
        box = this.boxes[index],
        d = v - this.c;
      const off =
        (d > 0.5 ? SPREAD_R : d < -0.5 ? -SPREAD_L : -SHIFT_ACTIVE) * spread;
      const phi = (arc[i] - shift + off) / RING;
      const active = v === this.active && this.mode !== 'shelf';
      const lift = (box.userData.lift +=
        ((this.hover === index && index !== mod(this.shown) ? 1 : 0) -
          box.userData.lift) *
        ease);
      const rr =
        RING + PULL * front[i] + lift * 0.08 + (active ? 0.08 * spread : 0);
      box.position.set(
        rr * Math.sin(phi),
        S / 2 + lift * 0.035,
        -RING + rr * Math.cos(phi)
      );
      box.rotation.set(0, phi + turns[i], 0);
      box.renderOrder = active ? 0 : 2;
      if (active && dive > 0) {
        const dir = box.position.clone().sub(this.camera.position),
          dist = dir.length();
        dir
          .normalize()
          .lerp(
            this.camera.getWorldDirection(new Vector3()),
            smooth(Math.min(1, dive * 1.5))
          )
          .normalize();
        box.position
          .copy(this.camera.position)
          .addScaledVector(dir, dist * Math.pow(0.17 / dist, dive));
        box.quaternion.slerp(this.camera.quaternion, dive);
      }
    }
  }
  dispose() {
    this.disposed = true;
    cancelFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    this.geometry.dispose();
    for (const m of new Set(this.boxes.flatMap((box) => box.material)))
      m.dispose();
    for (const map of this.maps) map.dispose();
    for (const { video: v } of this.videos) {
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
