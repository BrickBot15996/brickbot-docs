/** The films of our Into The Deep robot, made with tools/deep: for each stop, the second at which it ends. The names and the words are in src/i18n/en.ts (`itd`). */
export const FILMS = {
  /** a sample's way from the pile to the high basket, then the hang */
  sample: [2.8, 4.2, 5.7, 8.6, 12.3, 14.3, 21],
  /** the slides going up: each stage arrives when the string is a quarter shorter (eased, from 0.1 to 3.9) */
  up: [0.15, 1.34, 2, 2.66, 3.88, 4],
  /** the slides reaching out, lying flat */
  out: [0.2, 3.85, 4],
};
export type Film = keyof typeof FILMS;
/** How long a film is, in seconds. */
export const long = (film: Film) => FILMS[film].at(-1)!;
/** Which stop the film is at after `s` seconds. */
export const stopAt = (film: Film, s: number) => Math.max(0, FILMS[film].findIndex((end) => s < end || end === long(film)));
