import { Toy, clamp, holdPage } from '../lib/toy';

// centimetres, from the Competition Manual (TU15): R102 and R105
const BOX = { before: [45.7, 45.7], after: [61, 73.65] } as const, PIVOT = [34, 12] as const, ARM = 20, BODY = 36;
class FitBox extends Toy {
  setup() { this.onChange(() => this.draw()); this.drag('arm', (x, y) => clamp((Math.atan2(-y - PIVOT[1], x - PIVOT[0]) * 180) / Math.PI, 0, 90)); this.drag('lift', (_x, y) => clamp(((-y - 34) / 44) * 100, 0, 100)); this.draw(); }
  /** Dragging a part of the robot moves its slider. */
  drag(name: string, value: (x: number, y: number) => number) {
    const el = this.$(name), input = this.querySelector<HTMLInputElement>(`input[data-name="${name}"]`)!; let on = false; holdPage(el);
    el.addEventListener('pointerdown', (e) => { on = true; el.setPointerCapture((e as PointerEvent).pointerId); e.preventDefault(); });
    el.addEventListener('pointermove', (e) => { if (!on) return; const p = new DOMPoint((e as PointerEvent).clientX, (e as PointerEvent).clientY).matrixTransform(el.closest('svg')!.getScreenCTM()!.inverse()); input.value = String(value(p.x, p.y)); this.draw(); });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { on = false; });
  }
  draw() {
    const when = this.value('when') as 'before' | 'after', [w, h] = BOX[when], a = (Number(this.value('arm')) * Math.PI) / 180, top = 34 + Number(this.value('lift')) * 0.44;
    const reach = Math.max(BODY, PIVOT[0] + (ARM - 3) * Math.cos(a) + 3), overW = reach - w, overH = top - h, bad = overW > 0.05 || overH > 0.05;
    const set = (ref: string, o: Record<string, number>) => { for (const [k, v] of Object.entries(o)) this.$(ref).setAttribute(k, v.toFixed(2)); };
    set('box', { width: w, height: h, y: -h, x: 0 }); set('wide', { x: w / 2 }); set('high', { y: -h / 2 }); this.text('wide', this.say('cm', { n: this.num(w) })); this.text('high', this.say('cm', { n: this.num(h) }));
    for (const r of this.$('lift').querySelectorAll('.fitbox__rail')) { r.setAttribute('y', String(-top + 2)); r.setAttribute('height', String(top - 12)); } set('claw', { y: -top });
    this.$('arm').setAttribute('transform', `translate(${PIVOT[0]} ${-PIVOT[1]}) rotate(${-this.value('arm')})`); this.toggleAttribute('data-bad', bad);
    const n = (x: number) => this.num(x);
    if (!bad) return this.status(this.t[when === 'before' ? 'okBefore' : reach > BOX.before[0] || top > BOX.before[1] ? 'okAfter' : 'okSmall']!, 'good');
    this.status(overW > 0.05 && overH > 0.05 ? this.say('both', { w: n(overW), h: n(overH) }) : overW > 0.05 ? this.say('wide', { w: n(overW) }) : this.say('tall', { h: n(overH) }), 'bad');
  }
}
customElements.define('fit-box', FitBox);
