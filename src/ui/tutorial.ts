// Learn: short lessons on wiring and programming, done on the bench itself. Each step says what to do
// and ticks itself off when it's done (it watches the bench), and each lesson ends with what is
// different on a real bench, so what you learn here carries over to real parts.
import type { Project } from '../project';
import { getLang, setLang, t, type Lang } from '../i18n';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'style' && typeof v === 'string') e.setAttribute('style', v);
    else (e as any)[k] = v;
  }
  e.append(...kids);
  return e;
};

/** what the lessons need from the app */
export interface TutorialHost {
  project(): Project;
  mode(): 'build' | 'run' | 'paused';
  /** status lines of a part while running (empty when not running) */
  status(uid: string): string[];
  newBench(): void;
  setProgram(uid: string, source: string): void;
  openProgram(uid: string): void;
  checkOpened(): boolean;
}

interface Step {
  say: string; // what to do (a little HTML: <b>, <code>)
  done(t: Tools): boolean;
  code?: { board: string; source: string }; // an "Insert this code" button for the board of that type
}
interface Lesson { title: string; intro: string; steps: Step[]; real: string }

class Tools {
  constructor(private h: TutorialHost) {}
  parts(type: string) { return this.h.project().parts.filter((p) => p.type === type); }
  has(type: string, n = 1) { return this.parts(type).length >= n; }
  /** a wire from (type, pin) to (type, pin), either way round */
  wired(t1: string, p1: string, t2: string, p2: string) {
    const ty = (uid: string) => this.h.project().parts.find((p) => p.uid === uid)?.type;
    return this.h.project().wires.some((w) =>
      (ty(w.a.uid) === t1 && w.a.pin === p1 && ty(w.b.uid) === t2 && w.b.pin === p2) || (ty(w.b.uid) === t1 && w.b.pin === p1 && ty(w.a.uid) === t2 && w.a.pin === p2));
  }
  running() { return this.h.mode() !== 'build'; }
  status(type: string) { return this.parts(type).flatMap((p) => this.h.status(p.uid)).join(' '); }
  program(type: string) { return this.parts(type).map((p) => this.h.project().programs[p.uid]?.source ?? '').join('\n'); }
  checked() { return this.h.checkOpened(); }
}

const BLINK = `// ${t('code_blink')}
void setup() {
  pinMode(15, OUTPUT);          // ${t('code_blink_pin')}
}

void loop() {
  digitalWrite(15, HIGH);       // ${t('code_blink_high')}
  delay(500);
  digitalWrite(15, LOW);        // ${t('code_blink_low')}
  delay(500);
}
`;
const MOTOR = `// ${t('code_motor')}
// ${t('code_motor_pins')}
void setup() {
  pinMode(2, OUTPUT);
  pinMode(3, OUTPUT);
}

void loop() {
  digitalWrite(2, HIGH); digitalWrite(3, LOW);   // ${t('code_motor_fwd')}
  delay(2000);
  digitalWrite(2, LOW);  digitalWrite(3, LOW);   // ${t('code_motor_stop')}
  delay(1000);
  digitalWrite(2, LOW);  digitalWrite(3, HIGH);  // ${t('code_motor_back')}
  delay(2000);
  digitalWrite(2, LOW);  digitalWrite(3, LOW);   // ${t('code_motor_stop')}
  delay(1000);
}
`;
const SENSOR = `// ${t('code_sensor')}
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Wire.beginTransmission(0x68);   // ${t('code_sensor_addr')}
  Wire.write(0x6B);               // ${t('code_sensor_reg1')}
  Wire.write(0);                  // ${t('code_sensor_wake')}
  Wire.endTransmission();
}

void loop() {
  Wire.beginTransmission(0x68);
  Wire.write(0x3F);               // ${t('code_sensor_start')}
  Wire.endTransmission();
  Wire.requestFrom(0x68, 2);      // ${t('code_sensor_read')}
  int z = (Wire.read() << 8) | Wire.read();
  if (z > 32767) z -= 65536;      // ${t('code_sensor_signed')}
  Serial.print("${t('code_sensor_updown')}");
  Serial.print(z / 16384.0);      // ${t('code_sensor_g')}
  Serial.println(" g");
  delay(500);
}
`;

export const LESSONS: Lesson[] = [
  {
    title: t('lesson1_title'),
    intro: t('lesson1_intro'),
    steps: [
      { say: t('lesson1_step1'), done: (t) => t.has('battery-4aa') },
      { say: t('lesson1_step2'), done: (t) => t.has('led') },
      { say: t('lesson1_step3'), done: (t) => t.wired('battery-4aa', '+', 'led', 'A') },
      { say: t('lesson1_step4'), done: (t) => t.wired('battery-4aa', '-', 'led', 'K') },
      { say: t('lesson1_step5'), done: (t) => t.running() && /lit/.test(t.status('led')) },
    ],
    real: t('lesson1_real'),
  },
  {
    title: t('lesson2_title'),
    intro: t('lesson2_intro'),
    steps: [
      { say: t('lesson2_step1'), done: (t) => t.has('battery-4aa') && t.has('led') },
      { say: t('lesson2_step2'), done: (t) => t.has('button') },
      { say: t('lesson2_step3'), done: (t) => t.wired('battery-4aa', '+', 'button', '1') && t.wired('button', '2', 'led', 'A') && !t.wired('battery-4aa', '+', 'led', 'A') },
      { say: t('lesson2_step4'), done: (t) => t.running() && /lit/.test(t.status('led')) },
    ],
    real: t('lesson2_real'),
  },
  {
    title: t('lesson3_title'),
    intro: t('lesson3_intro'),
    steps: [
      { say: t('lesson3_step1'), done: (t) => t.has('maker-board') },
      { say: t('lesson3_step2'), done: (t) => t.has('led') },
      { say: t('lesson3_step3'), done: (t) => t.wired('maker-board', 'GP15', 'led', 'A') && (t.wired('maker-board', 'GND', 'led', 'K') || t.wired('maker-board', 'GND2', 'led', 'K')) },
      { say: t('lesson3_step4'), done: (t) => /digitalWrite\s*\(\s*15/.test(t.program('maker-board')), code: { board: 'maker-board', source: BLINK } },
      { say: t('lesson3_step5'), done: (t) => t.running() && /running/.test(t.status('maker-board')) },
    ],
    real: t('lesson3_real'),
  },
  {
    title: t('lesson4_title'),
    intro: t('lesson4_intro'),
    steps: [
      { say: t('lesson4_step1'), done: (t) => t.has('maker-board') && t.has('drv8833') && t.has('motor-tt') && t.has('battery-4aa') },
      { say: t('lesson4_step2'), done: (t) => t.wired('battery-4aa', '+', 'drv8833', 'VM') && t.wired('battery-4aa', '-', 'drv8833', 'GND') },
      { say: t('lesson4_step3'), done: (t) => t.wired('maker-board', 'GND', 'drv8833', 'GND') || t.wired('maker-board', 'GND2', 'drv8833', 'GND') },
      { say: t('lesson4_step4'), done: (t) => t.wired('maker-board', 'GP2', 'drv8833', 'AIN1') && t.wired('maker-board', 'GP3', 'drv8833', 'AIN2') },
      { say: t('lesson4_step5'), done: (t) => t.wired('drv8833', 'AOUT1', 'motor-tt', 'M+') && t.wired('drv8833', 'AOUT2', 'motor-tt', 'M-') },
      { say: t('lesson4_step6'), done: (t) => t.running() && /running/.test(t.status('maker-board')) && /digitalWrite\s*\(\s*2/.test(t.program('maker-board')), code: { board: 'maker-board', source: MOTOR } },
    ],
    real: t('lesson4_real'),
  },
  {
    title: t('lesson5_title'),
    intro: t('lesson5_intro'),
    steps: [
      { say: t('lesson5_step1'), done: (t) => t.has('maker-board') && t.has('mpu6050') },
      { say: t('lesson5_step2'), done: (t) => t.wired('maker-board', '3V3', 'mpu6050', 'VCC') && (t.wired('maker-board', 'GND', 'mpu6050', 'GND') || t.wired('maker-board', 'GND2', 'mpu6050', 'GND')) },
      { say: t('lesson5_step3'), done: (t) => t.wired('maker-board', 'SDA', 'mpu6050', 'SDA') && t.wired('maker-board', 'SCL', 'mpu6050', 'SCL') },
      { say: t('lesson5_step4'), done: (t) => t.running() && /running/.test(t.status('maker-board')) && /0x68/.test(t.program('maker-board')), code: { board: 'maker-board', source: SENSOR } },
    ],
    real: t('lesson5_real'),
  },
  {
    title: t('lesson6_title'),
    intro: t('lesson6_intro'),
    steps: [
      { say: t('lesson6_step1'), done: (t) => t.checked() },
      { say: t('lesson6_step2'), done: (t) => t.wired('battery-4aa', '+', 'battery-4aa', '-') || t.wired('battery-9v', '+', 'battery-9v', '-') },
      { say: t('lesson6_step3'), done: (t) => !t.wired('battery-4aa', '+', 'battery-4aa', '-') && !t.wired('battery-9v', '+', 'battery-9v', '-') },
    ],
    real: t('lesson6_real'),
  },
];

export class Tutorial {
  private panel: HTMLElement | null = null;
  private lesson = 0;
  private timer = 0;
  private t: Tools;
  private doneSteps = new Set<string>();
  constructor(private host: TutorialHost) {
    this.t = new Tools(host);
  }

  open(lesson = this.lesson) {
    this.lesson = lesson;
    if (!this.panel) {
      this.panel = el('div', { className: 'tut-panel' });
      document.body.append(this.panel);
      // (перетаскивание за шапку: делегируем на панель, шапка ищется в момент нажатия)
      this.panel.addEventListener('pointerdown', (e: PointerEvent) => {
        const head = (e.target as HTMLElement).closest('.tut-head');
        if (!head || (e.target as HTMLElement).closest('button, select')) return;
        const panel = this.panel!;
        const r = panel.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY, px = r.left, py = r.top;
        panel.style.left = `${px}px`; panel.style.top = `${py}px`;
        panel.style.right = 'auto'; panel.style.bottom = 'auto';
        const move = (ev: PointerEvent) => {
          panel.style.left = `${Math.max(0, Math.min(window.innerWidth - 60, px + ev.clientX - sx))}px`;
          panel.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, py + ev.clientY - sy))}px`;
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        e.preventDefault();
      });
      this.timer = window.setInterval(() => this.render(), 600);
    }
    this.render();
  }
  close() {
    clearInterval(this.timer);
    this.panel?.remove();
    this.panel = null;
  }

  private render() {
    if (!this.panel) return;
    const L = LESSONS[this.lesson];
    // steps are done in order, and stay done (stopping the run doesn't undo "press Run")
    let current = 0;
    while (current < L.steps.length && (this.doneSteps.has(`${this.lesson}:${current}`) || this.safe(L.steps[current]))) {
      this.doneSteps.add(`${this.lesson}:${current}`);
      current++;
    }
    const sig = `${this.lesson}:${current}`;
    if (this.panel.dataset.sig === sig) return;
    this.panel.dataset.sig = sig;
    const pick = el('select', { className: 'pm-input', onchange: (e: Event) => this.open(Number((e.target as HTMLSelectElement).value)) },
      ...LESSONS.map((l, i) => el('option', { value: String(i), textContent: l.title, selected: i === this.lesson }))) as HTMLSelectElement;
    const steps = L.steps.map((s, i) => {
      const state = i < current ? 'done' : i === current ? 'now' : 'later';
      const li = el('li', { className: `tut-step tut-${state}` });
      li.innerHTML = s.say; // (the lessons' own text, written above: no outside content)
      if (s.code && state === 'now') {
        const btn = el('button', { className: 'primary', textContent: t('tut_insert_code'), onclick: () => {
          const board = this.host.project().parts.find((p) => p.type === s.code!.board);
          if (!board) return alert(t('tut_board_first'));
          this.host.setProgram(board.uid, s.code!.source);
          this.host.openProgram(board.uid);
        } });
        li.append(el('div', { style: 'margin-top:6px' }, btn));
      }
      return li;
    });
    const done = current >= L.steps.length;
    this.panel.replaceChildren(
      el('div', { className: 'tut-head' }, el('b', { textContent: t('tut_title') }), pick, el('span', { style: 'flex:1' }), el('button', { textContent: '×', title: t('tut_close'), onclick: () => this.close() })),
      el('div', { className: 'tut-intro', textContent: L.intro }),
      el('ol', { className: 'tut-steps' }, ...steps),
      ...(done ? [el('div', { className: 'tut-done', textContent: t('tut_done') }, ...(this.lesson < LESSONS.length - 1 ? [el('button', { className: 'primary', textContent: t('tut_next'), onclick: () => this.open(this.lesson + 1) })] : []))] : []),
      el('div', { className: 'tut-real' }, el('b', { textContent: t('tut_real') }), L.real),
      el('div', { className: 'tut-foot' }, el('button', { textContent: t('tut_fresh'), title: t('tut_fresh_title'), onclick: () => {
        this.host.newBench();
        for (const k of [...this.doneSteps]) if (k.startsWith(`${this.lesson}:`)) this.doneSteps.delete(k);
        this.panel!.dataset.sig = '';
        this.render();
      } })),
    );
    console.info(`[learn] ${L.title}: step ${Math.min(current + 1, L.steps.length)} of ${L.steps.length}${done ? ' (done)' : ''}`);
  }
  private safe(s: Step) {
    try { return s.done(this.t); } catch { return false; }
  }
}
