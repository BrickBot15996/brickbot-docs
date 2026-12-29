const asked = new WeakMap<HTMLVideoElement, Promise<void>>();

/** Fetches a whole film before showing it. Our host answers a request for part of a file with all of it, and Safari on an iPhone refuses to play that. */
export function loadFilm(video: HTMLVideoElement, url: string) {
  if (!asked.has(video)) asked.set(video, fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => URL.createObjectURL(b), () => url)
    .then((src) => new Promise<void>((done) => { for (const e of ['loadedmetadata', 'error']) video.addEventListener(e, () => done(), { once: true }); video.preload = 'auto'; video.src = src; video.load(); })));
  return asked.get(video)!;
}
