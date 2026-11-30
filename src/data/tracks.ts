export type Locale = 'en' | 'ro';

export interface Track {
  id: string;
  num: string;
  slug: string;
  external?: boolean;
  label: Record<Locale, string>;
  shortLabel: Record<Locale, string>;
  description: Record<Locale, string>;
  tags: Record<Locale, string[]>;
}

export const TRACKS: Track[] = [
  {
    id: 'mechanical',
    num: '01',
    slug: 'mechanical/overview',
    label: {
      en: 'Mechanical & Assembly',
      ro: 'Mecanică și Asamblare',
    },
    shortLabel: {
      en: 'Mechanical',
      ro: 'Mecanică',
    },
    description: {
      en: 'Vendors, fasteners, drivetrains, power transmission, linear slides, and competition wiring.',
      ro: 'Furnizori, organe de asamblare, șasiuri, transmisii, glisiere liniare și cablare de competiție.',
    },
    tags: {
      en: ['Drivetrains', 'Slides', 'Wiring'],
      ro: ['Șasiuri', 'Glisiere', 'Cablare'],
    },
  },
  {
    id: 'cad',
    num: '02',
    slug: 'cad/overview',
    label: {
      en: 'CAD & 3D Printing',
      ro: 'CAD și Printare 3D',
    },
    shortLabel: {
      en: 'CAD & 3D',
      ro: 'CAD & 3D',
    },
    description: {
      en: 'Onshape team workflows, MKCad libraries, custom plates, materials, and fit tolerances.',
      ro: 'Fluxuri Onshape, biblioteci MKCad, plăci custom, materiale și toleranțe de printare.',
    },
    tags: {
      en: ['Onshape', 'Tolerances', 'Slicing'],
      ro: ['Onshape', 'Toleranțe', 'Printare'],
    },
  },
  {
    id: 'programming',
    num: '03',
    slug: 'programming/overview',
    label: {
      en: 'Programming & Control',
      ro: 'Programare și Control',
    },
    shortLabel: {
      en: 'Programming',
      ro: 'Programare',
    },
    description: {
      en: 'Java essentials, Android Studio, FTC SDK, PIDF loops, odometry, and autonomous.',
      ro: 'Bazele Java, Android Studio, FTC SDK, bucle PIDF, odometrie și autonomie.',
    },
    tags: {
      en: ['Java', 'PIDF', 'Auto'],
      ro: ['Java', 'PIDF', 'Autonomie'],
    },
  },
  {
    id: 'portfolio',
    num: '04',
    slug: 'portfolio/overview',
    label: {
      en: 'Engineering Portfolio',
      ro: 'Portofoliul Inginerului',
    },
    shortLabel: {
      en: 'Portfolio',
      ro: 'Portofoliu',
    },
    description: {
      en: '15-page layout systems, technical vs. non-technical balance, and iteration proof.',
      ro: 'Structura pe 15 pagini, echilibrul tehnic/non-tehnic și documentarea iterațiilor.',
    },
    tags: {
      en: ['Layout', 'Technical', 'Outreach'],
      ro: ['Layout', 'Tehnic', 'Outreach'],
    },
  },
  {
    id: 'judging',
    num: '05',
    slug: 'judging/overview',
    label: {
      en: 'Judging & Pit Prep',
      ro: 'Jurizare și Stand',
    },
    shortLabel: {
      en: 'Judging',
      ro: 'Jurizare',
    },
    description: {
      en: '5-minute presentation flow, tough Q&A preparation, and pit interview checklists.',
      ro: 'Discursul de 5 minute, pregătirea pentru întrebări și jurizarea de la stand.',
    },
    tags: {
      en: ['5-Min Pitch', 'Pit Q&A', 'Rubrics'],
      ro: ['Discurs', 'Stand', 'Criterii'],
    },
  },
  {
    id: 'resources',
    num: '06',
    slug: 'resources',
    external: true,
    label: {
      en: 'Curated Resources',
      ro: 'Resurse Selectate',
    },
    shortLabel: {
      en: 'Resources',
      ro: 'Resurse',
    },
    description: {
      en: 'Vetted external links to Game Manual 0, FIRST Docs, CTRL ALT FTC, vendors, and libraries.',
      ro: 'Linkuri verificate către Game Manual 0, FIRST Docs, CTRL ALT FTC, furnizori și librării.',
    },
    tags: {
      en: ['GM0', 'FTC Docs', 'Libraries'],
      ro: ['GM0', 'FTC Docs', 'Librării'],
    },
  },
];

export function getActiveTrackId(pathname: string): string {
  const clean = pathname.replace(/^\/(en|ro)\//, '').replace(/^\/+/, '');
  const firstSegment = clean.split('/')[0] ?? '';
  if (TRACKS.some((t) => t.id === firstSegment)) {
    return firstSegment;
  }
  return firstSegment === 'intro' ? 'intro' : '';
}
