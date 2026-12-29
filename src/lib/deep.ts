/** The films of our Into The Deep robot, made with tools/deep: for each stop, the second at which it ends. The names and the words are in src/i18n/en.ts (`itd`). */
export const FILMS = {
  /** a sample's way from the pile to the high basket, then the hang */
  sample: [1.4, 2.2, 3.2, 4.85, 7.1, 8.5, 14.5],
  /** the slides going up: each stage arrives when the string is a quarter shorter (eased, from 0.1 to 2.8) */
  up: [0.15, 0.84, 1.32, 1.79, 2.78, 3],
  /** the slides reaching out, lying flat */
  out: [0.2, 2.75, 3],
};
export type Film = keyof typeof FILMS;
/** How long a film is, in seconds. */
export const long = (film: Film) => FILMS[film].at(-1)!;
/** Which stop the film is at after `s` seconds. */
export const stopAt = (film: Film, s: number) => Math.max(0, FILMS[film].findIndex((end) => s < end || end === long(film)));
