// Measuring tools: a ruler (click two points: the distance between them) and a multimeter (click a pin:
// its voltage; a second pin: the voltage between them, live while running, with PWM and the current a
// part draws when its supply pins are probed).
import * as THREE from 'three';
import type { Circuit } from '../elec/circuit';
import type { PinRef } from '../project';
import type { Stage } from '../stage';
import { t } from '../i18n';

export interface InstrumentHost {
  stage: Stage;
  pinAt(ev: PointerEvent): PinRef | null;
  pinWorld(ref: PinRef, out: THREE.Vector3): boolean;
  circuit(): Circuit | null;
  pinLabel(ref: PinRef): string;
  hint(text: string): void;
  /** the parts (and the bench) a point can be picked on */
  pickRoots(): THREE.Object3D[];
  /** a part body's shapes (in its own frame): the ruler snaps to their corners and centres */
  shapesOf?(uid: string, body: string): { shape: import('../parts/types').Shape; pos?: [number, number, number]; rot?: [number, number, number, number] }[];
}

/** a ruler end: on a part's body (it moves with it) or a fixed point (the bench) */
interface End { obj: THREE.Object3D | null; local: THREE.Vector3; snapped: string | null }

const mark = (color: number) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  m.renderOrder = 20;
  m.visible = false;
  return m;
};

export class Instruments {
  mode: 'ruler' | 'meter' | null = null;
  private group = new THREE.Group();
  private a = mark(0x3fa9ff);
  private b = mark(0x3fa9ff);
  private line: THREE.Line;
  private label: HTMLDivElement;
  private pa: End | null = null;
  private pb: End | null = null;
  /** multimeter probes: red and black, on pins */
  private red: PinRef | null = null;
  private black: PinRef | null = null;
  onChange: () => void = () => {};

  constructor(private host: InstrumentHost) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.line = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0x3fa9ff, dashSize: 0.4, gapSize: 0.25, depthTest: false }));
    this.line.renderOrder = 20;
    this.line.visible = false;
    this.group.add(this.a, this.b, this.line);
    host.stage.overlay.add(this.group);
    this.label = document.createElement('div');
    this.label.className = 'instrument-label';
    this.label.hidden = true;
    document.body.append(this.label);
  }

  setMode(m: Instruments['mode']) {
    this.mode = this.mode === m ? null : m;
    this.clear();
    console.info(`[instruments] ${this.mode ?? 'off'}`);
    this.onChange();
    this.hintNow();
  }
  private clear() {
    this.pa = this.pb = null;
    this.red = this.black = null;
    this.a.visible = this.b.visible = this.line.visible = false;
    this.label.hidden = true;
  }
  hintNow() {
    if (this.mode === 'ruler') this.host.hint(this.pa && !this.pb ? t('inst_ruler_second') : t('inst_ruler_first'));
    else if (this.mode === 'meter') this.host.hint(this.red && !this.black ? t('inst_meter_second') : t('inst_meter_first'));
  }

  /** a click while a tool is out: true if it took it */
  click(ev: PointerEvent): boolean {
    if (!this.mode) return false;
    if (this.mode === 'ruler') {
      const hit = this.host.stage.pick(ev, this.host.pickRoots(), true);
      if (!hit) return true;
      const end = this.endAt(ev, hit.point, hit.object, !ev.altKey);
      if (!this.pa || this.pb) { this.pa = end; this.pb = null; }
      else this.pb = end;
      console.info(`[ruler] point ${this.pb ? 2 : 1}${end.snapped ? ` snapped to ${end.snapped}` : ''}${end.obj ? ` on ${end.obj.name}` : ' on the bench'}`);
    } else {
      const pin = this.host.pinAt(ev);
      if (!pin) return true;
      if (!this.red || this.black) { this.red = pin; this.black = null; }
      else this.black = pin;
    }
    this.hintNow();
    this.update();
    return true;
  }

  /** Where a click lands: the nearest corner, face centre or hole centre of the part under it (within
   *  14 pixels on screen; Alt: exactly where clicked), fixed to that part's body so it follows it. */
  private endAt(ev: PointerEvent, point: THREE.Vector3, object: THREE.Object3D, snap: boolean): End {
    let body: THREE.Object3D | null = object;
    while (body && !body.userData.isBody) body = body.parent;
    if (!body) return { obj: null, local: point.clone(), snapped: null };
    body.updateWorldMatrix(true, false);
    const inv = body.matrixWorld.clone().invert();
    let best: { p: THREE.Vector3; what: string } | null = null;
    if (snap && this.host.shapesOf) {
      const cam = this.host.stage.camera, r = this.host.stage.renderer.domElement.getBoundingClientRect();
      const screen = (p: THREE.Vector3) => {
        const v = p.clone().applyMatrix4(body!.matrixWorld).project(cam);
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      };
      let bd = 14;
      for (const c of this.host.shapesOf(body.userData.uid, body.userData.body)) {
        const cp = new THREE.Vector3(...(c.pos ?? [0, 0, 0])), cq = new THREE.Quaternion(...(c.rot ?? [0, 0, 0, 1]));
        const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(cq).add(cp);
        const cands: { p: THREE.Vector3; what: string }[] = [];
        const s2 = c.shape;
        if (s2.kind === 'box') {
          for (const x of [-s2.hx, s2.hx]) for (const y of [-s2.hy, s2.hy]) for (const z of [-s2.hz, s2.hz]) cands.push({ p: at(x, y, z), what: 'a corner' });
          for (const [x, y, z] of [[s2.hx, 0, 0], [-s2.hx, 0, 0], [0, s2.hy, 0], [0, -s2.hy, 0], [0, 0, s2.hz], [0, 0, -s2.hz]]) cands.push({ p: at(x, y, z), what: 'the middle of a face' });
          for (const x of [-s2.hx, s2.hx]) for (const y of [-s2.hy, s2.hy]) cands.push({ p: at(x, y, 0), what: 'the middle of an edge' });
          for (const y of [-s2.hy, s2.hy]) for (const z of [-s2.hz, s2.hz]) cands.push({ p: at(0, y, z), what: 'the middle of an edge' });
          for (const x of [-s2.hx, s2.hx]) for (const z of [-s2.hz, s2.hz]) cands.push({ p: at(x, 0, z), what: 'the middle of an edge' });
        } else if (s2.kind === 'cylinder') {
          cands.push({ p: at(0, s2.halfHeight, 0), what: 'the centre of a round face' }, { p: at(0, -s2.halfHeight, 0), what: 'the centre of a round face' }, { p: at(0, 0, 0), what: 'the centre' });
        } else if (s2.kind === 'ball') cands.push({ p: at(0, 0, 0), what: 'the centre' });
        for (const k of cands) {
          const sp = screen(k.p);
          const d = Math.hypot(sp.x - ev.clientX, sp.y - ev.clientY);
          if (d < bd) { bd = d; best = k; }
        }
      }
    }
    return best ? { obj: body, local: best.p, snapped: best.what } : { obj: body, local: point.clone().applyMatrix4(inv), snapped: null };
  }
  private worldOf(e: End) {
    return e.obj ? e.local.clone().applyMatrix4(e.obj.matrixWorld) : e.local.clone();
  }

  /** each frame: the markers, the line and the reading where they are now */
  update() {
    if (!this.mode) return;
    const tmp = new THREE.Vector3();
    let p1: THREE.Vector3 | null = null, p2: THREE.Vector3 | null = null;
    let text = '';
    if (this.mode === 'ruler') {
      p1 = this.pa && this.worldOf(this.pa); p2 = this.pb && this.worldOf(this.pb);
      if (p1 && p2) {
        const d = p2.clone().sub(p1);
        const snaps = [this.pa?.snapped, this.pb?.snapped].filter(Boolean);
        text = t('inst_ruler_result', { cm: d.length().toFixed(2), mm: (d.length() * 10).toFixed(1), x: Math.abs(d.x).toFixed(2), y: Math.abs(d.y).toFixed(2), z: Math.abs(d.z).toFixed(2), snaps: snaps.length ? t('inst_ruler_from_to', { a: this.pa?.snapped ?? t('inst_where_clicked'), b: this.pb?.snapped ?? t('inst_where_clicked') }) : '' });
      } else if (p1) text = t('inst_ruler_click_second', { snapped: this.pa?.snapped ? t('inst_ruler_first_on', { what: this.pa.snapped }) : '' });
    } else {
      if (this.red && this.host.pinWorld(this.red, tmp)) p1 = tmp.clone();
      if (this.black && this.host.pinWorld(this.black, tmp)) p2 = tmp.clone();
      text = this.reading();
    }
    this.a.visible = !!p1;
    this.b.visible = !!p2;
    (this.a.material as THREE.MeshBasicMaterial).color.set(this.mode === 'meter' ? 0xff3b30 : 0x3fa9ff);
    (this.b.material as THREE.MeshBasicMaterial).color.set(this.mode === 'meter' ? 0x222222 : 0x3fa9ff);
    if (p1) this.a.position.copy(p1);
    if (p2) this.b.position.copy(p2);
    this.line.visible = !!(p1 && p2);
    if (p1 && p2) {
      this.line.geometry.setFromPoints([p1, p2]);
      this.line.computeLineDistances();
    }
    // the reading, next to the middle of what's measured
    const at = p1 && p2 ? p1.clone().add(p2).multiplyScalar(0.5) : p1;
    if (!at || !text) { this.label.hidden = true; return; }
    const v = at.clone().project(this.host.stage.camera);
    const r = this.host.stage.renderer.domElement.getBoundingClientRect();
    this.label.hidden = v.z > 1;
    this.label.style.left = `${r.left + ((v.x + 1) / 2) * r.width + 14}px`;
    this.label.style.top = `${r.top + ((1 - v.y) / 2) * r.height - 10}px`;
    this.label.textContent = text;
  }

  /** the multimeter's reading now */
  private reading() {
    const c = this.host.circuit();
    if (!this.red) return '';
    const name = (p: PinRef) => this.host.pinLabel(p);
    if (!c) return t('inst_meter_not_running', { red: name(this.red), black: this.black ? t('inst_meter_to', { black: name(this.black) }) : '' });
    const vr = c.avg(this.red.uid, this.red.pin);
    const vb = this.black ? c.avg(this.black.uid, this.black.pin) : 0;
    const lines: string[] = [];
    if (vr === null || (this.black && vb === null)) lines.push(t('inst_meter_floating'));
    else lines.push(`${((vr ?? 0) - (vb ?? 0)).toFixed(3)} V`);
    const pwm = c.net(this.red.uid, this.red.pin)?.pwm;
    if (pwm) lines.push(t('inst_meter_pwm', { hz: Math.round(pwm.hz), duty: (pwm.duty * 100).toFixed(1) }));
    // the current a part draws, when both probes are on its own pins (its supply)
    if (this.black && this.black.uid === this.red.uid) {
      const d = c.devices.find((x) => x.view.inst.uid === this.red!.uid);
      if (d?.current) lines.push(t('inst_meter_draws', { ma: (d.current() * 1000).toFixed(1) }));
    }
    return `${name(this.red)}${this.black ? t('inst_meter_to', { black: name(this.black) }) : t('inst_meter_to_ground')}\n${lines.join('\n')}`;
  }

  dispose() {
    this.label.remove();
    this.group.removeFromParent();
  }
}
