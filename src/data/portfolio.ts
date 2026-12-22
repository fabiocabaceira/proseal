import { BEACON_PHOTOS, MORE_WORK, PROJECTS, type Photo } from './projects';

/* The portfolio on the home page (Ricardo, 22/12): one project at a time, never photographs of different projects in the
   same row. The groups are the ones of the works page; captions and alt text come from there, so they are written once. */
export interface PortfolioProject {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly where: string;
  readonly photos: readonly Photo[];
}
export interface PortfolioGroup {
  readonly title: string;
  readonly projects: readonly PortfolioProject[];
}

/** the photographs shown here, in order: always six, the number of thumbnails the layout is drawn for */
function pick(id: string, all: readonly Photo[], stems: string): readonly Photo[] {
  return stems.split(' ').map((stem) => {
    const found = all.find((p) => p.img === `projects/${id}/${stem}`);
    if (!found) throw new Error(`portfolio: no photograph ${id}/${stem}`);
    return found;
  });
}

function featured(id: string, kind: string, where: string, stems: string): PortfolioProject {
  const p = PROJECTS.find((x) => x.slug === id);
  if (!p) throw new Error(`portfolio: no project ${id}`);
  return { id, name: p.name, kind, where, photos: pick(id, p.photos, stems) };
}

function further(id: string, kind: string, stems: string): PortfolioProject {
  const p = MORE_WORK.find((x) => x.id === id);
  if (!p) throw new Error(`portfolio: no project ${id}`);
  return { id, name: p.title, kind, where: 'Gibraltar', photos: pick(id, p.photos, stems) };
}

export const PORTFOLIO: readonly PortfolioGroup[] = [
  {
    title: 'Completed',
    projects: [
      featured('buena-vista-villa', 'Luxury residential villas', 'South District', 'villa aerial pool terrace pool-sea kitchen'),
      featured('healy-house', 'Luxury private residence', 'South District', 'night-front night-courtyard living-bay bath-view living-room garden'),
      featured('gibmed-clinic-icc', 'Healthcare', 'Gibraltar', 'reception theatre recovery theatre-lights more-08 more-10'),
    ],
  },
  {
    title: 'Ongoing',
    projects: [
      { id: 'beacon-point', name: 'The Villas Beacon Point', kind: 'Residential development', where: 'Europa Point', photos: pick('beacon-point', BEACON_PHOTOS, 'apartments balconies terraces tower balcony-bay site-rock') },
      featured('turicum-private-bank', 'Commercial', 'Gibraltar', 'front door office washroom works-steel more-01'),
      featured('lancashire-house', 'Luxury residential house', 'Gibraltar', 'blockwork-bay slab-bay rebar-crew rebar-formwork courtyard steel-frame'),
    ],
  },
  {
    title: 'Further projects',
    projects: [
      further('beaulieu-house', 'Private house', 'infinity-pool pool-house staircase wine-cellar terrace bathroom'),
      further('bourne-place', 'Restoration', 'facade-after facade-before works-street roof-steel top-floor arch-door'),
      further('city-mill-lane', 'Refurbishment', 'facade-after facade-before side-after kitchen more-02 more-03'),
      further('freemantle-house', 'Contemporary homes', 'terrace living kitchen more-03 works-front street'),
    ],
  },
];
