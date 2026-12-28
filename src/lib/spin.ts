import { clamp, holdPage } from './toy';
/** Turn a part by dragging the drawing sideways and up or down. Swiping up and down on a phone still scrolls the page unless `both`. */
export function spin(el: SVGSVGElement, view: { yaw: number; pitch: number }, moved: () => void, both = false) {
  let id = -1, x = 0, y = 0; holdPage(el, !both); el.classList.add('spin'); el.style.touchAction = both ? 'none' : 'pan-y';
  el.addEventListener('pointerdown', (e) => { if (id >= 0 || e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; el.setPointerCapture(id); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const k = 200 / el.clientHeight; view.yaw -= (e.clientX - x) * k; view.pitch = clamp(view.pitch + (e.clientY - y) * k, -90, 90); x = e.clientX; y = e.clientY; moved(); });
  for (const k of ['pointerup', 'pointercancel'] as const) el.addEventListener(k, (e) => { if (e.pointerId === id) id = -1; });
}
/** Where a pointer is, in the drawing's own units. */
export const spot = (e: PointerEvent, el: SVGElement) => new DOMPoint(e.clientX, e.clientY).matrixTransform((el.closest('svg') ?? (el as SVGSVGElement)).getScreenCTM()!.inverse());
