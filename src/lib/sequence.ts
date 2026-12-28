export type Job = 'open' | 'wait' | 'feed' | 'close';
/** Seconds each command takes in the drawing. */
export const LAST: Record<Job, number> = { open: 0, wait: 0.5, feed: 2.2, close: 0 };
/** What a list of commands does to the balls. Time runs slower than on the robot. */
export function judge(jobs: Job[], parallel: boolean) {
  if (parallel && jobs.length > 1 && jobs.includes('feed')) return jobs.includes('open') ? 'together' : 'jam';
  const f = jobs.indexOf('feed'); if (f < 0) return 'nofeed';
  const last = jobs.slice(0, f).filter((j) => j !== 'wait').pop(); if (last !== 'open') return 'jam';
  if (!jobs.slice(jobs.lastIndexOf('open', f), f).includes('wait')) return 'slow';
  return jobs.lastIndexOf('close') > jobs.lastIndexOf('open') ? 'good' : 'left';
}
