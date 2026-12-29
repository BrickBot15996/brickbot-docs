/** The real claw of our Into the Deep robot, and a real sample in it. One unit is one millimetre, times `k`. */
import { lay, put } from './shots';
/** The fingers turn about (±PIVOT, 0) and meet a 38 mm sample when each has turned GRIP degrees; its middle is then REACH ahead. */
const PIVOT = 9.5, REACH = 55;
export const GRIP = 33;
/** Seen along the finger axles, pointing up: `open` is how many degrees each finger is away from the sample. The palm is drawn in front, or see-through behind the gears. */
export const clawTop = (k: number, open: number, sample = true, bare = false) => { const palm = `<g ${bare ? 'opacity=".45"' : ''}>${lay('claw-palm', k)}</g>`, fingers = ([['left', -1], ['right', 1]] as const).map(([n, s]) => `<g transform="translate(${s * PIVOT * k} 0) rotate(${(-s * (GRIP - open)).toFixed(2)})">${lay(`claw-finger-${n}`, k)}</g>`).join(''); return `${sample ? put('sample-end', 0, -REACH * k, k) : ''}${bare ? palm + fingers : fingers + palm}`; };
/** Seen from the side, pointing right, closed on a sample that stands upright; `on` goes over the sample's middle. */
export const clawSide = (k: number, on = '') => `<g transform="translate(${REACH * k} 0) rotate(90)">${put('sample-yellow', 0, 0, k)}</g>${lay('claw-side', k)}<g transform="translate(${REACH * k} 0)">${on}</g>`;
