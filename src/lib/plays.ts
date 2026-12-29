/**
 * The toys made of a drawing with controls under it: which file in src/toys holds each, what the drawing's viewBox is, and its controls. The words are in src/i18n/play.ts.
 *   slide: name, from, to, start, step, show the value       pick: name, choices, which one is on       tick: boxes, the ones that start ticked
 *   out: numbers the toy fills in ("speed" is labelled by the word "speedL")       go: buttons (name, or name=forward right turn)       stops: a row of names
 */
export type Control = ['slide', string, number, number, number, number?, boolean?] | ['pick', string, string[], number?] | ['tick', string[], string[]?] | ['out', string[]] | ['go', string[]] | ['stops'];
interface Play { file: string; view?: string; two?: boolean; bleed?: boolean; controls: Control[] }
const plays = <T extends Record<string, Play>>(p: T) => p as { [K in keyof T]: Play };
export const PLAYS = plays({
  // Mecanum drivetrain
  'mecanum-drive': { file: 'mecanum', view: '-108 -62 216 124', controls: [['go', ['ahead1=1 0 0', 'side1=0 1 0', 'diagonal1=1 1 0', 'spin1=0 0 1']]] },
  'move-weight': { file: 'mecanum', view: '-108 -46 216 118', two: true, controls: [['slide', 'x', -55, 55, -50], ['slide', 'y', 5, 72, 40], ['pick', 'drive', ['go', 'still', 'stop'], 1]] },
  'lift-pod': { file: 'mecanum', view: '-108 -50 216 104', two: true, controls: [['pick', 'pod', ['loose', 'sprung']], ['out', ['real', 'think']], ['go', ['go']]] },
  // Slides
  'next-pulley': { file: 'slides', view: '-108 -62 216 124', controls: [['go', ['again']]] },
  'up-down': { file: 'slides', view: '-108 -62 216 134', two: true, controls: [['slide', 'h', 0, 100, 40], ['slide', 'd', 20, 60, 28, 2, true]] },
  'beat-clock': { file: 'slides', view: '-108 -96 216 160', two: true, controls: [['pick', 'rpm', ['1150', '435', '312', '223', '117'], 4], ['slide', 'mm', 20, 70, 30, 2, true], ['pick', 'n', ['1', '2']], ['go', ['go']]] },
  'reach-out': { file: 'slides', view: '-108 -50 216 112', two: true, controls: [['slide', 'out', 0, 100, 30], ['slide', 'over', 10, 80, 15, 5, true], ['out', ['reach', 'sag']]] },
  // The Into the Deep intake
  'one-cycle': { file: 'sample', view: '-108 -46 216 108', controls: [['stops'], ['slide', 'at', 0, 100, 0], ['go', ['go']]] },
  'tube-length': { file: 'sample', view: '-108 -50 216 104', two: true, controls: [['slide', 'len', 15, 55, 20, 1, true], ['slide', 'speed', 10, 100, 60]] },
  'yes-no': { file: 'sample', view: '-108 -52 216 96', two: true, controls: [['pick', 'team', ['red', 'blue']], ['go', ['go']]] },
  // The DECODE intake and transfers
  'faster-than': { file: 'decode', view: '-108 -66 216 128', two: true, controls: [['slide', 'roll', 2, 40, 10, 1, true], ['slide', 'drive', 2, 20, 15, 1, true]] },
  'the-gap': { file: 'decode', view: '-108 -78 216 140', controls: [['slide', 'mm', 0, 30, 2, 1, true]] },
  'to-centre': { file: 'decode', view: '-86 -72 216 166', controls: [['slide', 'at', 0, 100, 0]] },
  'four-enough': { file: 'decode', view: '-108 -76 216 138', controls: [['go', ['feed', 'reset']]] },
  'four-tower': { file: 'decode', view: '-108 -76 216 138', controls: [['go', ['feed', 'shoot']]] },
  // Claws
  'pick-up': { file: 'claw', view: '-108 -106 216 168', two: true, controls: [['pick', 'shape', ['flat', 'lip', 'soft']], ['go', ['go']]] },
  'two-fingers': { file: 'claw', view: '-108 -74 216 138', controls: [['slide', 'open', 0, 33, 20, 1, true]] },
  'turn-wrist': { file: 'claw', view: '-108 -98 216 160', two: true, controls: [['slide', 'swing', 0, 100, 0], ['pick', 'joint', ['none', 'pitch', 'roll']]] },
  'hand-over': { file: 'claw', view: '-108 -50 216 112', two: true, controls: [['slide', 'open', 10, 90, 30, 5, true], ['slide', 'close', 10, 90, 50, 5, true], ['go', ['go']]] },
  // Shooters and turrets
  'launch-it': { file: 'shooter', view: '-108 -62 216 128', two: true, controls: [['slide', 'v', 40, 80, 50, 1, true], ['slide', 'a', 35, 75, 45, 1, true], ['go', ['go']]] },
  'four-shots': { file: 'shooter', view: '-108 -52 216 108', two: true, controls: [['pick', 'mass', ['light', 'heavy']], ['pick', 'drive', ['bit', 'full']], ['go', ['go']]] },
  'turret-open': { file: 'shooter', view: '-108 -114 216 206', controls: [['slide', 'open', 0, 100, 0], ['go', ['see_hood', 'see_flywheel', 'see_motors', 'see_base', 'see_ring']]] },
  'draw-curve': { file: 'shooter', view: '-108 -54 216 114', two: true, controls: [['slide', 'm', 10, 40, 15, 5, true], ['out', ['says']], ['go', ['go', 'bad', 'clear']]] },
  'rip-cable': { file: 'shooter', view: '-108 -76 216 152', two: true, controls: [['slide', 'round', -360, 360, 0, 5], ['slide', 'limit', 180, 270, 200, 10, true], ['out', ['angle']]] },
  // Arms and dropdowns
  'hold-out': { file: 'arms', view: '-108 -106 216 170', two: true, controls: [['slide', 'r', 5, 40, 35, 1, true], ['slide', 'a', 0, 90, 0, 1, true], ['out', ['torque']]] },
  'keep-level': { file: 'arms', view: '-108 -92 216 156', two: true, controls: [['slide', 'a', 0, 150, 40, 1, true], ['pick', 'belt', ['none', 'same', 'big', 'half']], ['out', ['tilt']]] },
  'belt-bars': { file: 'arms', view: '-108 -46 216 110', controls: [['slide', 'a', -25, 125, 30]] },
  'add-spring': { file: 'arms', view: '-108 -104 216 168', two: true, controls: [['slide', 'a', 0, 85, 10], ['slide', 'k', 0, 120, 0, 5], ['out', ['motor']]] },
  'pivot-link': { file: 'arms', view: '-108 -72 216 134', two: true, controls: [['slide', 'down', 0, 100, 0], ['pick', 'how', ['pivot', 'link']]] },
  'uneven-floor': { file: 'arms', view: '-108 -58 216 120', two: true, controls: [['slide', 'x', 0, 100, 0], ['pick', 'how', ['stiff', 'soft']]] },
  // Plan the robot
  'weigh-up': { file: 'plan', view: '-108 -54 216 96', controls: [['slide', 'fast', 0, 5, 4], ['slide', 'simple', 0, 5, 2], ['slide', 'safe', 0, 5, 1]] },
  'share-out': { file: 'plan', view: '-108 -50 216 104', controls: [['tick', ['drive', 'intake', 'transfer', 'shooter', 'turret', 'slides', 'arm', 'claw'], ['drive']]] },
  'tip-over': { file: 'plan', view: '-108 -90 216 152', two: true, controls: [['tick', ['battery', 'shooter', 'slides'], ['battery', 'shooter', 'slides']], ['out', ['cgmm']], ['go', ['go']]] },
  'fit-layout': { file: 'plan', view: '-108 -104 216 172', controls: [['go', ['again']]] },
  'no-battery': { file: 'plan', view: '-108 -104 216 172', controls: [['go', ['again']]] },
  'ten-wider': { file: 'plan', view: '-108 -92 216 166', controls: [['slide', 'w', 340, 480, 420, 10], ['out', ['shaft1', 'inside', 'rollers']]] },
  // Custom parts
  'one-variable': { file: 'make', view: '-108 -76 216 156', two: true, controls: [['slide', 'd', 8, 22, 14, 1, true], ['pick', 'how', ['typed', 'variable']]] },
  'shaft-gap': { file: 'make', view: '-108 -66 216 116', two: true, controls: [['slide', 'off', -20, 30, 12, 1, true], ['pick', 'kind', ['gears', 'belt']]] },
  'twist-it': { file: 'make', view: '-108 -54 216 120', two: true, controls: [['slide', 'n', 2, 8, 2, 1, true], ['slide', 'force', 0, 100, 60]] },
  'cut-out': { file: 'make', view: '-108 -76 216 156', two: true, controls: [['slide', 'rib', 2, 9, 7, 1, true], ['out', ['weight', 'saved']], ['go', ['all', 'none']]] },
  'bend-four': { file: 'make', view: '-108 -52 216 112', controls: [['pick', 'stuff', ['alu', 'poly', 'carbon', 'birch']], ['slide', 'load', 0, 100, 0]] },
  'laser-cut': { file: 'make', view: '-108 -80 216 164', two: true, controls: [['pick', 'order', ['inside1', 'outside']], ['slide', 'at', 0, 100, 0], ['go', ['go']]] },
  'print-test': { file: 'make', view: '-108 -96 216 150', two: true, controls: [['pick', 'plastic', ['pla', 'petg', 'abs', 'tpu']], ['pick', 'test', ['heat', 'hit', 'bend']], ['go', ['go']]] },
  'layer-pull': { file: 'make', view: '-108 -60 216 126', two: true, controls: [['slide', 'turn', 0, 90, 0, 15, true], ['out', ['holds']], ['go', ['go']]] },
  'right-gap': { file: 'make', view: '-108 -46 216 96', controls: [['slide', 'gap', -10, 60, 0, 5, true]] },
  'air-holes': { file: 'make', view: '-108 -52 216 106', controls: [['tick', ['left', 'middle', 'right']], ['go', ['go']]] },
  // Wiring
  'turn-on': { file: 'wires', view: '-108 -66 216 132', controls: [['go', ['go', 'see_main', 'see_feed', 'see_motor', 'see_servo', 'see_sensor']]] },
  'find-way': { file: 'wires', view: '-108 -62 216 124', controls: [['go', ['again', 'show']]] },
  'tug-it': { file: 'wires', view: '-108 -40 216 80', two: true, controls: [['slide', 'force', 0, 100, 0], ['pick', 'clamp', ['no', 'yes']]] },
  'cable-slide': { file: 'wires', view: '-108 -50 216 106', two: true, controls: [['slide', 'out', 0, 100, 0], ['pick', 'how', ['loose', 'chain', 'coil', 'reel']]] },
  'turn-snap': { file: 'wires', view: '-108 -62 216 124', two: true, controls: [['slide', 'a', -300, 300, 0, 5, true], ['out', ['left']], ['go', ['again']]] },
  'probe-it': { file: 'wires', view: '-112 -62 224 104', controls: [['go', ['again']]] },
  // Make it better
  'cycle-time': { file: 'better', view: '-108 -40 216 102', two: true, controls: [['slide', 'there', 1, 6, 4, 0.5, true], ['slide', 'grab', 1, 6, 5, 0.5, true], ['slide', 'back', 1, 6, 4, 0.5, true], ['slide', 'shoot', 1, 6, 3, 0.5, true], ['out', ['one', 'n']]] },
  'what-helped': { file: 'better', view: '-108 -56 216 112', controls: [['tick', ['rubber', 'hood', 'speed']], ['go', ['go', 'again']]] },
  'three-weeks': { file: 'better', view: '-108 -50 216 92', two: true, controls: [['slide', 'build', 0, 21, 0, 1, true], ['out', ['score']]] },
  'ninety-five': { file: 'better', view: '-108 -34 216 70', two: true, controls: [['slide', 'n', 1, 12, 10, 1, true], ['slide', 'p', 80, 100, 95, 1, true], ['out', ['clean']]] },
  'race-self': { file: 'better', view: '-108 -50 216 100', two: true, controls: [['slide', 'kg', 8, 18, 15, 1, true], ['out', ['gap']], ['go', ['go']]] },
  'lose-grams': { file: 'better', view: '-240 -310 480 320', controls: [['tick', ['pockets', 'screws', 'brackets', 'cables', 'gearbox', 'axles']], ['out', ['sum']]] },
  'practice-curve': { file: 'better', view: '-108 -54 216 104', two: true, controls: [['slide', 'h', 0, 40, 0, 1, true], ['out', ['drive', 'make']]] },
  'field-drill': { file: 'better', view: '-108 -64 216 128', controls: [['pick', 'drill', ['stop', 'eight', 'fetch', 'call']]] },
  // Programming
  'git-tree': { file: 'code', view: '-108 -44 216 88', controls: [['go', ['branch', 'commit', 'push=x', 'merge=x', 'again=x']]] },
  'power-number': { file: 'code', view: '-60 -46 120 92', controls: [['slide', 'power', -1, 1, 0.5, 0.1, true]] },
  'loop-ring': { file: 'opmode', view: '-108 -68 216 136', controls: [['slide', 'speed', 0, 12, 0.5, 0.5]] },
  'robot-froze': { file: 'opmode', view: '-108 -62 216 124', two: true, controls: [['pick', 'code', ['sleep', 'command']], ['go', ['go']]] },
  'loop-rate': { file: 'opmode', view: '-108 -32 216 58', two: true, controls: [['slide', 'reads', 0, 20, 14, 1, true], ['slide', 'writes', 0, 14, 6, 1, true], ['tick', ['bulk']], ['out', ['ms', 'hz']]] },
  'pad-live': { file: 'opmode', view: '-88 -62 176 112', controls: [['out', ['x', 'y', 'trig', 'shots']]] },
  'brake-coast': { file: 'hardware', view: '-108 -40 216 94', two: true, controls: [['pick', 'mode', ['brake', 'coast']], ['out', ['roll']], ['go', ['go']]] },
  'tick-count': { file: 'hardware', view: '-108 -50 216 100', controls: [['out', ['ticks', 'turns', 'cm']], ['go', ['zero']]] },
  'ignores-me': { file: 'hardware', view: '-108 -40 216 80', two: true, controls: [['slide', 'power', 0, 1, 0, 0.01, true], ['pick', 'delta', ['0.05', '0.005']], ['out', ['sent', 'writes']]] },
  'servo-step': { file: 'hardware', view: '-108 -56 216 112', two: true, controls: [['slide', 'pos', 0, 1, 0.1, 0.01, true], ['out', ['amps']]] },
  'servo-fight': { file: 'hardware', view: '-112 -50 224 100', two: true, controls: [['slide', 'offset', -4, 6, -2, 0.5, true], ['out', ['amps']]] },
  'ball-count': { file: 'hardware', view: '-108 -76 216 136', controls: [['out', ['count', 'intake', 'transfer']], ['go', ['add', 'take=x']]] },
  'intake-machine': { file: 'subsystems', view: '-108 -60 216 120', controls: [['out', ['intake', 'transfer', 'dropdown']], ['go', ['run', 'back=x', 'fourth=x', 'shot=x']]] },
  'full-intake': { file: 'subsystems', view: '-114 -54 184 122', controls: [['tick', ['hold', 'full', 'raise'], ['hold', 'full', 'raise']], ['go', ['add', 'empty=x']]] },
  'mecanum-code': { file: 'mecanum', view: '-108 -62 216 124', controls: [['out', ['forward', 'sideways', 'turning_', 'fl', 'fr', 'bl', 'br']]] },
  'two-drivers': { file: 'subsystems', view: '-108 -62 216 124', two: true, controls: [['slide', 'heading', 0, 180, 180, 15, true], ['go', ['away', 'reset=x']]] },
  'done-yet': { file: 'commands', view: '-108 -50 216 100', controls: [['go', ['go']]] },
  'build-shot': { file: 'commands', view: '-112 -66 224 132', controls: [['pick', 'group', ['Sequential', 'Parallel']], ['go', ['go', 'clear=x']], ['go', ['open=x', 'wait=x', 'feed=x', 'close=x']]] },
  'only-p': { file: 'control', view: '-108 -62 216 124', two: true, controls: [['slide', 'p', 0, 400, 5, 5, true], ['go', ['jump']], ['out', ['error', 'power']]] },
  'add-d': { file: 'control', view: '-108 -62 216 124', two: true, controls: [['slide', 'd', 0, 100, 0, 2, true], ['go', ['jump']]] },
  'let-go': { file: 'control', view: '-108 -62 216 124', controls: [['tick', ['f', 's'], ['f', 's']], ['out', ['error', 'power']]] },
  'jump-glide': { file: 'control', view: '-108 -62 216 124', two: true, controls: [['slide', 'top', 40, 160, 100, 10, true], ['slide', 'push', 50, 600, 200, 25, true], ['go', ['go']], ['out', ['time']]] },
  'hold-speed': { file: 'control', view: '-108 -62 216 124', two: true, controls: [['slide', 'f', 0, 6, 0, 0.1, true], ['slide', 'p', 0, 60, 0, 1, true], ['go', ['go']], ['out', ['hits']]] },
  'full-power': { file: 'control', view: '-108 -62 216 124', two: true, controls: [['slide', 'under', 20, 200, 60, 10, true], ['go', ['go']], ['out', ['with_', 'without']]] },
  'dead-wheels': { file: 'auto', view: '-108 -62 216 124', two: true, controls: [['slide', 'turn', 0, 360, 0, 15, true], ['out', ['fwd', 'side']], ['out', ['x', 'y', 'h']], ['go', ['zero']]] },
  'find-pose': { file: 'auto', view: '-92 -80 184 160', two: true, controls: [['slide', 'turn', 0, 345, 0, 15, true], ['go', ['check']], ['go', ['c0=x', 'c1=x', 'c2=x']]] },
  'drift-reset': { file: 'auto', view: '-92 -80 184 160', controls: [['out', ['cycles', 'error']], ['go', ['cycle', 'corner=x', 'anywhere=x']]] },
  'three-turns': { file: 'auto', view: '-108 -52 216 104', controls: [['go', ['go']]] },
  'build-auto': { file: 'auto', view: '-92 -80 184 172', controls: [['tick', ['shoot', 'fetch', 'park'], ['shoot', 'fetch']], ['slide', 'start', 0, 100, 100, 5, true], ['go', ['go']], ['out', ['time', 'balls']]] },
  'keep-looking': { file: 'smart', view: '-108 -66 216 132', two: true, controls: [['slide', 'heading', 0, 360, 0, 5, true], ['out', ['target', 'robot', 'turret']]] },
  'save-wires': { file: 'smart', view: '-70 -72 140 144', two: true, controls: [['slide', 'heading', 0, 360, 270, 5, true], ['go', ['spin']], ['out', ['want', 'turret']]] },
  'test-shots': { file: 'smart', view: '-112 -60 224 122', controls: [['go', ['bad', 'reset=x']]] },
  'three-suspects': { file: 'smart', view: '-108 -40 216 80', controls: [['go', ['q0=x', 'q1=x', 'q2=x', 'q3=x']], ['go', ['code=x', 'wiring=x', 'mech=x', 'again=x']]] },
  'half-page-budget': { file: 'pages', view: '-108 -46 216 92', two: true, controls: [['slide', 'parts', 0, 5000, 4000, 250, true], ['slide', 'travel', 0, 3000, 1500, 250, true], ['slide', 'events', 0, 2000, 750, 250, true], ['out', ['rest']]] },
  'five-years': { file: 'pages', view: '-108 -62 216 124', two: true, controls: [['tick', ['teach'], ['teach']], ['go', ['go']]] },
  'interview-clock': { file: 'interview', view: '-108 -52 216 104', two: true, controls: [['slide', 'min', 0, 10, 0, 0.5, true], ['go', ['go']]] },
});
export type PlayName = keyof typeof PLAYS;
