import { en, type Strings } from './en';
const all: Record<string, { [K in keyof Strings]?: Partial<Strings[K]> }> = { en };
export const strings = <K extends keyof Strings>(locale: string | undefined, key: K): Strings[K] => ({ ...en[key], ...all[locale ?? 'en']?.[key] });
