/** Angles in degrees, counter-clockwise. The turret counts from the back of the robot and may turn 135° each way, so it can't look over the intake. */
export const LIMIT = 135;
export const wrap = (a: number) => { const w = ((((a + 180) % 360) + 360) % 360) - 180; return w === -180 ? 180 : w; };
export const bearing = (x: number, y: number, tx: number, ty: number) => (Math.atan2(ty - y, tx - x) * 180) / Math.PI;
/** Where the turret should look, and whether it can. Out of reach, it waits at the nearer end. */
export function aim(toTarget: number, heading: number) { const want = wrap(toTarget - heading - 180); return { want, angle: Math.max(-LIMIT, Math.min(LIMIT, want)), free: Math.abs(want) <= LIMIT }; }
