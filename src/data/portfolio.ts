import { BEACON_PHOTOS, MORE_WORK, PROJECTS, type Photo } from './projects';

/* The portfolio on the home page (Ricardo, 22/12): one project at a time, never photographs of different projects in the
   same row. The names are set in type, not the clients' own logos. Captions and alt text come from the works page data;
   the remaining projects are on the works page. */
export interface PortfolioProject {
  /** the project's anchor on the works page */
  readonly id: string;
  /** its style in the grid (.tw-<mark>) */
  readonly mark: string;
  readonly name: string;
  /** the name as it is set: a small line above, the main line, a small line below */
  readonly pre?: string;
  readonly main: string;
  readonly post?: string;
  readonly kind: string;
  readonly where: string;
  readonly photos: readonly Photo[];
}

/** the photographs shown here, in order: always six, the number of thumbnails the layout is drawn for */
function pick(id: string, stems: string): readonly Photo[] {
  const all = id === 'beacon-point' ? BEACON_PHOTOS : (PROJECTS.find((x) => x.slug === id) ?? MORE_WORK.find((x) => x.id === id))?.photos ?? [];
  return stems.split(' ').map((stem) => {
    const found = all.find((p) => p.img === `projects/${id}/${stem}`);
    if (!found) throw new Error(`portfolio: no photograph ${id}/${stem}`);
    return found;
  });
}

export const PORTFOLIO: readonly PortfolioProject[] = [
  { id: 'turicum-private-bank', mark: 'turicum', name: 'Turicum Private Bank', main: 'Turicum', post: 'Private Bank', kind: 'Commercial', where: 'Gibraltar', photos: pick('turicum-private-bank', 'front door office washroom works-steel more-01') },
  { id: 'gibmed-clinic-icc', mark: 'gibmed', name: 'GibMed Clinic ICC', main: 'GibMed', post: 'Clinic ICC', kind: 'Healthcare', where: 'Gibraltar', photos: pick('gibmed-clinic-icc', 'reception theatre recovery theatre-lights more-08 more-10') },
  { id: 'lancashire-house', mark: 'lancashire', name: 'Lancashire House', main: 'Lancashire', post: 'House', kind: 'Luxury residential house', where: 'Gibraltar', photos: pick('lancashire-house', 'blockwork-bay slab-bay rebar-crew rebar-formwork courtyard steel-frame') },
  { id: 'buena-vista-villa', mark: 'buena-vista', name: 'Buena Vista Villas', main: 'Buena Vista', post: 'Villas', kind: 'Luxury residential villas', where: 'South District', photos: pick('buena-vista-villa', 'villa aerial pool terrace pool-sea kitchen') },
  { id: 'healy-house', mark: 'healy', name: 'Healy House', main: 'Healy House', kind: 'Luxury private residence', where: 'South District', photos: pick('healy-house', 'night-front night-courtyard living-bay bath-view living-room garden') },
  { id: 'beacon-point', mark: 'beacon', name: 'The Villas Beacon Point', pre: 'The Villas', main: 'Beacon Point', kind: 'Residential development', where: 'Europa Point', photos: pick('beacon-point', 'apartments balconies terraces tower balcony-bay site-rock') },
  { id: 'beaulieu-house', mark: 'beaulieu', name: 'Beaulieu House', main: 'Beaulieu', post: 'House', kind: 'Private house', where: 'Gibraltar', photos: pick('beaulieu-house', 'infinity-pool pool-house staircase wine-cellar terrace bathroom') },
  { id: 'bourne-place', mark: 'bourne', name: 'Bourne Place building', main: 'Bourne Place', post: 'Building', kind: 'Restoration', where: 'Gibraltar', photos: pick('bourne-place', 'facade-after facade-before works-street roof-steel top-floor arch-door') },
  { id: 'city-mill-lane', mark: 'city-mill', name: '3 City Mill Lane', main: '3 City Mill', post: 'Lane', kind: 'Refurbishment', where: 'Gibraltar', photos: pick('city-mill-lane', 'facade-after facade-before side-after kitchen more-02 more-03') },
  { id: 'freemantle-house', mark: 'freemantle', name: 'Freemantle House', main: 'Freemantle', post: 'House', kind: 'Contemporary homes', where: 'Gibraltar', photos: pick('freemantle-house', 'terrace living kitchen more-03 works-front street') },
];
