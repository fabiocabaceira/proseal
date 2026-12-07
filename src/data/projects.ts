/* The works page, project by project.
   To add photographs to a project: save each one under public/img/projects/<slug>/ in two widths, <stem>-900.webp and
   <stem>-1600.webp, then list it in that project's photos as { img: 'projects/<slug>/<stem>', caption, alt }.
   A project with no photographs shows a titled panel in their place, so nothing else on the page has to change. */

import type { IconName } from '../components/works/Icon';

/** one line of a project's fact sheet: the type, the location, the status and our part in it */
export interface Fact {
  readonly icon: IconName;
  readonly label: string;
  readonly value: string;
}

/** a key feature, shown as a chip with its icon */
export interface Feature {
  readonly icon: IconName;
  readonly text: string;
}

export interface Photo {
  /** file stem under img/: the grid shows -900, full screen shows -1600 */
  readonly img: string;
  readonly caption: string;
  readonly alt: string;
}

export interface Project {
  readonly slug: string;
  readonly name: string;
  readonly kind: string;
  readonly place: string;
  readonly status: string;
  readonly text: readonly string[];
  readonly facts: readonly Fact[];
  readonly features: readonly Feature[];
  readonly photos: readonly Photo[];
  /** a line under the photographs, where they are not photographs of the finished work */
  readonly credit?: string;
}

/* the current projects, as presented by the company */
export const PROJECTS: readonly Project[] = [
  {
    slug: 'buena-vista-villa',
    name: 'Buena Vista Villas',
    kind: 'Luxury residential villas',
    place: 'Gibraltar',
    status: 'Current project',
    text: [
      'ProSeal is building these luxury villas in the South District, one of the company’s principal residential projects.',
      'They are being built to a high specification, with a strong emphasis on quality, craftsmanship and attention to detail at every stage.',
    ],
    facts: [
      { icon: 'villa', label: 'Type', value: 'Luxury residential villas' },
      { icon: 'pin', label: 'Location', value: 'South District' },
      { icon: 'crane', label: 'Status', value: 'Under construction' },
      { icon: 'tools', label: 'Our work', value: 'New build' },
    ],
    features: [],
    /* 7/12 (Fábio): every photograph from «Photos for website 3 · Buena Vista (mais fotos)», the 2012-14 phases included */
    photos: [
      { img: 'projects/buena-vista-villa/villa', caption: 'The villa, with its infinity pool and green roof', alt: 'A white modern villa with a green roof, an infinity pool on its terrace and gardens below' },
      { img: 'projects/buena-vista-villa/aerial', caption: 'Seen from above, with the Rock behind', alt: 'Aerial view of modern white villas with green roofs and pools along a road below the Rock of Gibraltar' },
      { img: 'projects/buena-vista-villa/pool', caption: 'The pool and gardens', alt: 'A curved swimming pool seen from above, surrounded by gardens, parasols and stone walls' },
      { img: 'projects/buena-vista-villa/terrace', caption: 'From the terrace, across the Strait to Africa', alt: 'A terrace with two sun loungers behind floor-to-ceiling glass, looking across the sea to the mountains of Africa' },
      { img: 'projects/buena-vista-villas/render-terraces', caption: 'The design · terraces above the bay', alt: 'Computer-generated view of white houses with solar panels and terraces, looking over the bay' },
      { img: 'projects/buena-vista-villas/render-front', caption: 'The design · the front of a house', alt: 'Computer-generated view of a white house with timber panels, trees and a paved drive' },
      { img: 'projects/buena-vista-villas/entrance', caption: 'Finished · an entrance', alt: 'The stone-clad entrance of a finished white house, with two stone spheres on the paving' },
      { img: 'projects/buena-vista-villas/pool', caption: 'Finished · a pool above the sea', alt: 'A small pool on a terrace with timber decking, looking down to the sea' },
      { img: 'projects/buena-vista-villas/kitchen', caption: 'Finished · a kitchen with a view of the bay', alt: 'A kitchen island with pendant lights in front of tall windows looking out to the bay' },
      { img: 'projects/buena-vista-villas/living', caption: 'Finished · a stone feature wall with a fireplace', alt: 'A living room with a stone-clad wall, a built-in fireplace and a polished marble floor' },
      { img: 'projects/buena-vista-villas/bedroom', caption: 'Finished · full-height glazing to the sea', alt: 'A bedroom with timber flooring and full-height glazing looking out to the sea' },
      { img: 'projects/buena-vista-villas/bedroom-2', caption: 'Finished · a bedroom', alt: 'A bedroom with a dark timber bed and headboard and timber flooring' },
      { img: 'projects/buena-vista-villas/dressing', caption: 'Finished · a dressing area', alt: 'A dark timber partition with a mirror and a floating shelf, on a timber floor' },
      { img: 'projects/buena-vista-villas/wardrobe', caption: 'Finished · a walk-in wardrobe', alt: 'A walk-in wardrobe with dark timber shelving and a central island of drawers' },
      { img: 'projects/buena-vista-villas/bath', caption: 'Finished · a freestanding bath', alt: 'A freestanding bath seen through a doorway, with a timber floor in front' },
      { img: 'projects/buena-vista-villas/basin', caption: 'Finished · a marble washbasin', alt: 'A marble washbasin with a slim chrome tap, against a mosaic wall' },
      { img: 'projects/buena-vista-villas/stair', caption: 'Finished · the stairwell', alt: 'A stairwell seen from above, with a glass balustrade and a cluster of glass pendant lights' },
      { img: 'projects/buena-vista-villas/rooflight', caption: 'Finished · a glass rooflight above the sea', alt: 'A glass rooflight set into a terrace, with the sea far below' },
      { img: 'projects/buena-vista-villas/october-2012', caption: 'October 2012 · the site from above', alt: 'The site from above at the start of the works, with the town and the bay beyond' },
      { img: 'projects/buena-vista-villas/december-2012', caption: 'December 2012 · steel frames across the site', alt: 'The site from above with steel frames going up, and the town and the bay beyond' },
      { img: 'projects/buena-vista-villas/december-2012-b', caption: 'December 2012 · frames rising above the bay', alt: 'Steel frames and materials across the site, with the bay and the coast beyond' },
      { img: 'projects/buena-vista-villas/february-2013', caption: 'February 2013 · roofs on, frames rising beside them', alt: 'Houses with their roofs on beside new steel frames and a crane, with the bay behind' },
      { img: 'projects/buena-vista-villas/october-2013', caption: 'October 2013 · finished houses beside the next blocks', alt: 'Finished white houses beside blocks still under construction, with the Rock behind' },
      { img: 'projects/buena-vista-villas/march-2014', caption: 'March 2014 · the houses taking shape below the Rock', alt: 'New houses with slate roofs and solar panels on a hillside below the Rock, with the bay behind' },
      { img: 'projects/buena-vista-villas/works-rock', caption: 'On site · excavating the rock', alt: 'Workers and a small excavator cutting into the rock, seen from above' },
      { img: 'projects/buena-vista-villas/works-site', caption: 'On site · the site under the crane', alt: 'The site with a tower crane, frames going up and a block wall in front' },
      { img: 'projects/buena-vista-villas/works-crane', caption: 'On site · the tower crane over the frames', alt: 'A tower crane above steel frames and scaffolding under a cloudy sky' },
      { img: 'projects/buena-vista-villas/works-delivery', caption: 'On site · a delivery under the crane', alt: 'A lorry and steel sections on the site, with the frames and the crane behind' },
      { img: 'projects/buena-vista-villas/works-scaffold-1', caption: 'On site · scaffolding along a block', alt: 'Scaffolding along a new block, with a worker walking below' },
      { img: 'projects/buena-vista-villas/works-scaffold-2', caption: 'On site · boarded walls behind the scaffolding', alt: 'A new block with boarded walls behind scaffolding, against a blue sky' },
      { img: 'projects/buena-vista-villas/works-scaffold-house', caption: 'On site · a house under scaffolding', alt: 'A three-storey house with its walls boarded, inside scaffolding' },
      { img: 'projects/buena-vista-villas/facade', caption: 'On site · the frame of a new block', alt: 'A worker in a hi-vis vest in front of a three-storey block with its steel frame and boards exposed' },
      { img: 'projects/buena-vista-villas/green-roof', caption: 'On site · a green roof, with the crane behind', alt: 'A planted green roof on a white building, with a tower crane and the sea behind' },
      { img: 'rock', caption: 'Beneath the Rock', alt: 'A timber-frame house under scaffolding, with the Rock of Gibraltar behind' },
      { img: 'terrace', caption: 'One street, every stage', alt: 'A row of new houses at different stages of construction along the same street' },
      { img: 'frame-1', caption: 'Timber frames going up', alt: 'Two timber-frame houses rising inside scaffolding, with a worker on the roof' },
      { img: 'frame-2', caption: 'Materials lifted to the roof', alt: 'A lorry-mounted crane lifting materials to a roof as it is boarded' },
      { img: 'frame-3', caption: 'Under scaffolding', alt: 'A three-storey house under scaffolding' },
      { img: 'site-view', caption: 'The site from above', alt: 'A ProSeal housing site seen from above, with the Bay of Gibraltar behind' },
      { img: 'projects/buena-vista-villa/works-formwork', caption: 'On site, November 2025 · formwork and steel above the sea', alt: 'Workers in hard hats fixing steel and formwork for a concrete wall, with the sea and the coast of Africa behind' },
      { img: 'projects/buena-vista-villa/works-excavation', caption: 'On site, October 2025 · excavation', alt: 'An excavator working in a rock excavation on a cliff-top site, with the sea behind' },
    ],
    credit: 'The first six images are computer-generated, based on the architect’s designs; the rest are photographs of the finished homes and from the site.',
  },
  {
    slug: 'healy-house',
    name: 'Healy House',
    kind: 'Luxury private residence',
    place: 'South District, Gibraltar',
    status: 'Current project',
    text: [
      'Healy House is a substantial property in the South District that once operated as a nursing home.',
      'ProSeal is carrying out an extensive refurbishment and modernisation to transform it into a high-end private residence.',
    ],
    facts: [
      { icon: 'house', label: 'Type', value: 'Luxury private residence' },
      { icon: 'pin', label: 'Location', value: 'South District' },
      { icon: 'crane', label: 'Status', value: 'Works in progress' },
      { icon: 'tools', label: 'Our work', value: 'Refurbishment and modernisation' },
    ],
    features: [
      { icon: 'history', text: 'Formerly a nursing home' },
      { icon: 'bed', text: 'Six bedrooms' },
      { icon: 'bath', text: 'Six bathrooms' },
      { icon: 'pool', text: 'Private infinity pool' },
      { icon: 'cinema', text: 'Dedicated cinema room' },
      { icon: 'sauna', text: 'Sauna' },
      { icon: 'gym', text: 'Gymnasium' },
    ],
    photos: [
      { img: 'projects/healy-house/night-front', caption: 'The front at night', alt: 'The white facade of a large house lit at night, with wall lights and dormer windows' },
      { img: 'projects/healy-house/night-courtyard', caption: 'The courtyard at night', alt: 'A paved courtyard in front of a white house lit at night' },
      { img: 'projects/healy-house/living-bay', caption: 'Glass doors to the terrace and the bay', alt: 'A bright room with a wide sliding glass door open to a terrace, looking over the bay' },
      { img: 'projects/healy-house/bath-view', caption: 'A freestanding bath with a view of the bay', alt: 'A white freestanding bath beside a tall window looking over the bay and the port' },
      { img: 'projects/healy-house/living-room', caption: 'Open-plan living space', alt: 'A large white open-plan room with pendant lights and glass doors along one side' },
      { img: 'projects/healy-house/garden', caption: 'The garden from above', alt: 'A lawn and terraced garden beside the house, seen from above' },
      { img: 'projects/healy-house/more-03', caption: 'A bright room with glass doors to the terrace', alt: 'An empty room with timber flooring and a tall glass door to a terrace' },
      { img: 'projects/healy-house/more-04', caption: 'A hallway opening to the garden', alt: 'A white hallway with a lit ceiling coffer and glass doors open to the garden' },
      { img: 'projects/healy-house/works-front', caption: 'During the works · the front under scaffolding', alt: 'The front of the former nursing home under scaffolding, with rubble and a cement mixer in front' },
      { img: 'projects/healy-house/works-above', caption: 'During the works · seen from above', alt: 'The site seen from above during the works, with new walls and gabions going up' },
      { img: 'projects/healy-house/more-01', caption: 'During the works · the old facade', alt: 'The old facade with scaffolding and a cement mixer in front' },
      { img: 'projects/healy-house/more-02', caption: 'During the works · new gabion walls and steps', alt: 'New steps between stone-filled gabion walls, with a hedge above' },
    ],
  },
  {
    slug: 'turicum-private-bank',
    name: 'Turicum Private Bank',
    kind: 'Commercial development',
    place: 'Gibraltar',
    status: 'Current project',
    text: [
      'ProSeal has completed a full refurbishment and major alterations to the building, and is now constructing a complete new floor.',
      'The bank has remained fully operational throughout, so every stage is planned, coordinated and communicated to keep the work safe and efficient.',
    ],
    facts: [
      { icon: 'bank', label: 'Type', value: 'Private bank premises' },
      { icon: 'pin', label: 'Location', value: 'Main Street' },
      { icon: 'crane', label: 'Status', value: 'New floor under construction' },
      { icon: 'tools', label: 'Our work', value: 'Refurbishment, alterations and a new floor' },
    ],
    features: [
      { icon: 'roller', text: 'Full refurbishment' },
      { icon: 'bricks', text: 'Major alterations' },
      { icon: 'layers', text: 'A complete new floor' },
      { icon: 'open', text: 'Bank open throughout the works' },
    ],
    photos: [
      { img: 'projects/turicum-private-bank/front', caption: 'The front of the bank', alt: 'A three-storey building with red shutters and stone arches on a Gibraltar street' },
      { img: 'projects/turicum-private-bank/door', caption: 'The restored entrance', alt: 'A black panelled door in a carved stone doorway with an arched fanlight' },
      { img: 'projects/turicum-private-bank/office', caption: 'A finished office', alt: 'A bright empty office with timber-effect flooring and built-in shelving' },
      { img: 'projects/turicum-private-bank/washroom', caption: 'A finished washroom', alt: 'A washbasin set against grey tiles below a window' },
      { img: 'projects/turicum-private-bank/more-04', caption: 'A finished WC', alt: 'A wall-hung toilet in a cubicle lined with large grey tiles' },
      { img: 'projects/turicum-private-bank/more-05', caption: 'A paved courtyard', alt: 'Dark slabs set in light gravel outside a white door' },
      { img: 'projects/turicum-private-bank/works-steel', caption: 'During the works · new steel frame', alt: 'A new steel frame inside the old building, with a ladder below, during the works' },
      { img: 'projects/turicum-private-bank/works-rebar', caption: 'During the works · steel mesh for a new floor', alt: 'Steel reinforcing mesh laid across a floor ready for concrete, during the works' },
      { img: 'projects/turicum-private-bank/more-01', caption: 'During the works · a new floor inside the old walls', alt: 'A new concrete floor being laid inside the building, between brick piers and props' },
      { img: 'projects/turicum-private-bank/more-02', caption: 'During the works · a new floor slab', alt: 'A wet new concrete slab between old walls' },
      { img: 'projects/turicum-private-bank/more-03', caption: 'During the works · scaffolding inside the building', alt: 'Scaffolding and a steel column rising inside the stripped building' },
    ],
  },
  {
    slug: 'lancashire-house',
    name: 'Lancashire House',
    kind: 'Luxury residential house',
    place: 'Gibraltar',
    status: 'Current project',
    text: [
      'ProSeal has carried out major alterations to the existing house and, as the development continues, is now building a new luxury residence within its grounds.',
      'The project combines extensive work on an established high-end home with new-build construction on the same site.',
    ],
    facts: [
      { icon: 'house', label: 'Type', value: 'Luxury residential house' },
      { icon: 'pin', label: 'Location', value: 'South District' },
      { icon: 'crane', label: 'Status', value: 'New residence under construction' },
      { icon: 'tools', label: 'Our work', value: 'Alterations and new build' },
    ],
    features: [
      { icon: 'bricks', text: 'Major alterations to the existing house' },
      { icon: 'newhouse', text: 'New luxury residence within the grounds' },
    ],
    /* Ricardo, «Photos for website 3», 3/12/2026: site photographs, then two computer-generated views of the design */
    photos: [
      { img: 'projects/lancashire-house/blockwork-bay', caption: 'On site · new block walls above the bay', alt: 'New concrete block walls rising on the site, with steel bars standing up and the bay and the coast beyond' },
      { img: 'projects/lancashire-house/slab-bay', caption: 'On site · a new concrete floor, looking out to the bay', alt: 'A new concrete slab overhead and scaffolding at the edge, with workers and the bay beyond' },
      { img: 'projects/lancashire-house/rebar-crew', caption: 'On site · fixing steel for the foundations', alt: 'Workers in hard hats fixing steel reinforcement in timber formwork, with the existing walls behind' },
      { img: 'projects/lancashire-house/rebar-formwork', caption: 'On site · steel and formwork ready for concrete', alt: 'Steel reinforcement in yellow formwork seen from above, ready for the concrete' },
      { img: 'projects/lancashire-house/courtyard', caption: 'On site · the works under scaffolding', alt: 'The house under scaffolding, with workers in the courtyard and palms beside it' },
      { img: 'projects/lancashire-house/scaffold', caption: 'On site · scaffolding along the house', alt: 'Scaffolding with red netting along the side of the house, above new concrete steps' },
      { img: 'projects/lancashire-house/steel-frame', caption: 'On site · light-gauge steel framing', alt: 'Light-gauge steel wall frames standing on the site, with steel sections stacked in front' },
      { img: 'projects/lancashire-house/first-fix', caption: 'Inside · walls and pipework before the finishes', alt: 'A room with block walls, new pipework and a concealed toilet frame fixed to the wall' },
      { img: 'projects/lancashire-house/services', caption: 'Inside · services in the ceiling', alt: 'A bare room with ducts, pipes and cables run across the ceiling' },
      { img: 'projects/lancashire-house/more-01', caption: 'On site · netting and scaffolding at the entrance', alt: 'Scaffolding with red netting above the entrance, with rubbish bags and timber in front' },
      { img: 'projects/lancashire-house/render-1', caption: 'The design · computer-generated view', alt: 'Computer-generated view of the house from above, with a green roof, a pool and terraced gardens' },
      { img: 'projects/lancashire-house/render-2', caption: 'The design · computer-generated view', alt: 'Computer-generated view of the house and its pools from a neighbouring property' },
    ],
    credit: 'The last two images are computer-generated views of the design; the rest are photographs from the site.',
  },
  {
    slug: 'gibmed-clinic-icc',
    name: 'GibMed Clinic ICC',
    kind: 'Healthcare · specialist clinical facility',
    place: 'Gibraltar',
    status: 'Current project',
    text: [
      'ProSeal is transforming GibMed Clinic into a specialist clinical facility, constructing and fitting out highly technical clinical spaces and the infrastructure that supports them.',
      'The work calls for detailed planning, close coordination with the client and specialist contractors, and careful management of the technical requirements of medical equipment.',
    ],
    facts: [
      { icon: 'clinic', label: 'Type', value: 'Specialist clinical facility' },
      { icon: 'pin', label: 'Location', value: 'ICC, Casemates Square' },
      { icon: 'crane', label: 'Status', value: 'Works in progress' },
      { icon: 'tools', label: 'Our work', value: 'Construction and fit-out' },
    ],
    features: [
      { icon: 'cross', text: 'Operating theatre' },
      { icon: 'scan', text: 'X-ray and MRI rooms' },
      { icon: 'bed', text: 'Recovery facilities and patient bed spaces' },
      { icon: 'rooms', text: 'Clinical rooms and supporting areas' },
    ],
    photos: [
      { img: 'projects/gibmed-clinic-icc/reception', caption: 'The reception', alt: 'A white reception desk with the clinic name on the wall, a waiting area and a plant' },
      { img: 'projects/gibmed-clinic-icc/theatre', caption: 'An operating theatre', alt: 'An operating theatre with an operating table, surgical lights and equipment' },
      { img: 'projects/gibmed-clinic-icc/recovery', caption: 'The recovery area', alt: 'A recovery ward with patient trolleys in a row, under a bright ceiling' },
      { img: 'projects/gibmed-clinic-icc/theatre-lights', caption: 'Surgical lights and wall screen', alt: 'A clinical room with ceiling-mounted surgical lights and a screen set into the wall' },
      { img: 'projects/gibmed-clinic-icc/washroom', caption: 'A washroom', alt: 'A washroom with a marble-effect wall panel, a round lit mirror and a basin' },
      { img: 'projects/gibmed-clinic-icc/more-08', caption: 'A finished corridor', alt: 'A long white corridor with timber-effect flooring and panel lights' },
      { img: 'projects/gibmed-clinic-icc/more-09', caption: 'A clinical workroom', alt: 'A clinical room with a stainless-steel bench, shelving and a grey floor' },
      { img: 'projects/gibmed-clinic-icc/more-10', caption: 'A shower room', alt: 'A shower room with a marble-effect wall panel, a glass enclosure and a toilet' },
      { img: 'projects/gibmed-clinic-icc/more-11', caption: 'A treatment room with ceiling-mounted equipment', alt: 'A clinical room with a ceiling-mounted equipment frame and a wall screen' },
      { img: 'projects/gibmed-clinic-icc/more-12', caption: 'The electrical switchroom', alt: 'A row of grey electrical switch panels, with a stepladder beside them' },
      { img: 'projects/gibmed-clinic-icc/more-13', caption: 'Control panels', alt: 'Grey control panels with indicator lights, in a plant room' },
      { img: 'projects/gibmed-clinic-icc/more-14', caption: 'A staff room', alt: 'A staff room with a grey sofa, a coffee table and a wall-mounted screen' },
      { img: 'projects/gibmed-clinic-icc/more-15', caption: 'Corridors and doors', alt: 'A corridor with white doors and timber-effect flooring, leading to a reception' },
      { img: 'projects/gibmed-clinic-icc/more-16', caption: 'The main corridor', alt: 'A long corridor with timber-effect flooring, white doors and an exit sign at the end' },
      { img: 'projects/gibmed-clinic-icc/more-17', caption: 'An accessible shower room', alt: 'A shower room with grab rails, a glass enclosure and a porthole window' },
      { img: 'projects/gibmed-clinic-icc/more-18', caption: 'A sterile store', alt: 'A store room with stainless-steel shelving and equipment along a white wall' },
      { img: 'projects/gibmed-clinic-icc/more-19', caption: 'The recovery bay', alt: 'A recovery area with patient trolleys and a sink unit, under panel lights' },
      { img: 'projects/gibmed-clinic-icc/more-20', caption: 'The nurses’ station', alt: 'A curved reception counter with a patterned front, beside the recovery area' },
      { img: 'projects/gibmed-clinic-icc/works-corridor', caption: 'During the works · studwork and insulation', alt: 'A corridor of steel studs with insulation between them, during the works' },
      { img: 'projects/gibmed-clinic-icc/works-insulation', caption: 'During the works · walls going up', alt: 'Steel stud walls with insulation and a mobile scaffold, during the works' },
      { img: 'projects/gibmed-clinic-icc/more-01', caption: 'During the works · the old ceiling coming down', alt: 'Ceiling tiles half removed above a stepladder in an empty room' },
      { img: 'projects/gibmed-clinic-icc/more-02', caption: 'Before · the empty floor', alt: 'A large empty floor with the ceiling grid exposed and windows along one side' },
      { img: 'projects/gibmed-clinic-icc/more-03', caption: 'During the works · the floor stripped back', alt: 'A stripped concrete floor and columns in the empty space' },
      { img: 'projects/gibmed-clinic-icc/more-04', caption: 'During the works · services exposed in the ceiling', alt: 'A long space with the ceiling opened up and services exposed overhead' },
      { img: 'projects/gibmed-clinic-icc/more-05', caption: 'During the works · new stud walls set out', alt: 'New steel stud frames set out across the floor' },
      { img: 'projects/gibmed-clinic-icc/more-06', caption: 'During the works · a corridor of new studs', alt: 'A long corridor lined with new steel studs' },
      { img: 'projects/gibmed-clinic-icc/more-07', caption: 'During the works · walls boarded and taped', alt: 'White boarded walls with service panels, and hazard tape across a doorway' },
    ],
  },
];

/* the fact sheets of the further projects, shown beside their photographs */
export const BEACON_FACTS: readonly Fact[] = [
  { icon: 'estate', label: 'Type', value: 'Residential development' },
  { icon: 'pin', label: 'Location', value: 'Europa Point' },
  { icon: 'crane', label: 'Status', value: 'In development' },
  { icon: 'tools', label: 'Our work', value: 'Building the development' },
];
export const BEACON_FEATURES: readonly Feature[] = [
  { icon: 'townhouse', text: 'Townhouses' },
  { icon: 'villa', text: 'Villas' },
  { icon: 'apartments', text: 'Luxury apartments' },
  { icon: 'pool', text: 'Communal pool' },
  { icon: 'parking', text: 'Underground car park' },
  { icon: 'sun', text: 'Solar PV panels' },
  { icon: 'sea', text: 'Views across the Strait to Morocco' },
];
export const GUN_WHARF_FACTS: readonly Fact[] = [
  { icon: 'heritage', label: 'Type', value: 'Historic building' },
  { icon: 'pin', label: 'Location', value: 'HM Naval Base' },
  { icon: 'crane', label: 'Status', value: 'Works carried out' },
  { icon: 'tools', label: 'Our work', value: 'Restoration and steel framing' },
];
export const GUN_WHARF_FEATURES: readonly Feature[] = [
  { icon: 'truss', text: 'Iron roof trusses repainted' },
  { icon: 'sun', text: 'Roof lights opened up' },
  { icon: 'studs', text: 'New light-gauge steel framing' },
];

/* photographs from the site of The Villas Beacon Point (Ricardo, 1/12), shown before the developer's renders */
export const BEACON_PHOTOS: readonly Photo[] = [
  { img: 'projects/beacon-point/balconies', caption: 'The curved balconies', alt: 'A residential block with curved balconies stepping back floor by floor, under a cloudy sky' },
  { img: 'projects/beacon-point/apartments', caption: 'The apartments', alt: 'An apartment block with glass balconies and timber-effect cladding' },
  { img: 'projects/beacon-point/tower', caption: 'Glass balconies and timber fins', alt: 'A white block with glass balconies and vertical timber-effect fins against a blue sky' },
  { img: 'projects/beacon-point/balcony-bay', caption: 'From a balcony, across the bay', alt: 'A curved balcony with a glass balustrade looking over the homes and across the bay' },
  { img: 'projects/beacon-point/terraces', caption: 'The terraces and the bay', alt: 'Townhouses with terraces seen from above, with scaffolding beside them and the bay behind' },
  { img: 'projects/beacon-point/interior', caption: 'Inside an apartment', alt: 'An empty room with timber flooring and full-height glazing' },
  { img: 'projects/beacon-point/site-rock', caption: 'The site, with the Rock behind', alt: 'The development under construction with a tower crane and the Rock of Gibraltar behind' },
      { img: 'projects/beacon-point/more-01', caption: 'Inside · a living space with sea views', alt: 'An empty room with timber flooring and windows looking out to the sea' },
      { img: 'projects/beacon-point/more-02', caption: 'The underground car park', alt: 'A large underground car park with columns, lighting and services along the ceiling' },
      { img: 'projects/beacon-point/more-03', caption: 'From a balcony, across the Strait', alt: 'A glass balcony looking over the townhouses and across the sea to the mountains of Morocco' },
      { img: 'projects/beacon-point/more-05', caption: 'A walkway along the terraces', alt: 'A paved walkway between white walls along the townhouses, with workers at the far end' },
      { img: 'projects/beacon-point/more-06', caption: 'Townhouses with timber fins', alt: 'Townhouses with glass balconies and vertical timber fins, with a worker in hi-vis on the terrace' },
      { img: 'projects/beacon-point/more-09', caption: 'The townhouses and their gardens', alt: 'A row of townhouses with lawns in front, and scaffolding on the block beside them' },
      { img: 'projects/beacon-point/more-10', caption: 'The apartment block with curved balconies', alt: 'A white apartment block with curved balconies stepping out, beside a paved courtyard' },
  { img: 'projects/beacon-point/works-foundations', caption: 'During the works · foundations, 2024', alt: 'Steel reinforcement and foundations on the site, with an excavator, in 2024' },
      { img: 'projects/beacon-point/more-04', caption: 'During the works · an excavator beside the new homes', alt: 'A small excavator and stacked materials in front of a new white block with scaffolding' },
      { img: 'projects/beacon-point/more-07', caption: 'During the works · blocks rising beside the crane', alt: 'New blocks rising beside a tower crane, with the site hoarding in front' },
      { img: 'projects/beacon-point/more-08', caption: 'During the works · the pool shell', alt: 'The concrete shell of the communal pool between the new homes, under a cloudy sky' },
      { img: 'projects/beacon-point/more-11', caption: 'During the works · paving the terraces', alt: 'Workers in hi-vis laying paving on the terraces in front of the white townhouses' },
];

/* the developer's renders of The Villas Beacon Point, Europa Point: not ours, credited wherever they are shown */
export const BEACON_RENDERS: readonly Photo[] = [
  { img: 'beacon-villa', caption: 'The villas · developer’s render', alt: 'Developer’s render of a villa at Beacon Point, with glass balconies and timber screens' },
  { img: 'beacon-group', caption: 'The terraces · developer’s render', alt: 'Developer’s render of the homes at Beacon Point, with glass balconies and garden terraces' },
  { img: 'beacon-poolday', caption: 'The communal pool · developer’s render', alt: 'Developer’s render of the communal pool at Beacon Point, with palms and townhouses around it' },
];

export const GUN_WHARF: readonly Photo[] = [
  { img: 'gunwharf-arch', caption: 'Gun Wharf · the iron roof, restored', alt: 'Stone arch and repainted iron roof trusses at Gun Wharf' },
  { img: 'gunwharf-roof', caption: 'Gun Wharf · beneath the trusses', alt: 'The iron roof at Gun Wharf seen from inside, with the roof lights open to the sky' },
  { img: 'lgfs-a', caption: 'Gun Wharf · new light-gauge steel framing', alt: 'New light-gauge steel framing standing inside the Gun Wharf building' },
  { img: 'lgfs-b', caption: 'Gun Wharf · steel studs in place', alt: 'A corridor of light-gauge steel studs inside Gun Wharf' },
];

/* photographs from ProSeal sites that are not tied to a named project */
export interface PhotoSet {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly features?: readonly Feature[];
  readonly photos: readonly Photo[];
}

export const SITE_PHOTOS: readonly PhotoSet[] = [
  {
    id: 'electrical',
    title: 'Electrical installations',
    text: 'From the distribution boards to cable trays, risers and solar panels on the roof: electrical work by ProSeal Electrics.',
    photos: [
      { img: 'electrical/solar-sea', caption: 'Solar panels on a roof above the bay', alt: 'A row of black solar panels on a roof, with the bay and the coast behind' },
      { img: 'electrical/board', caption: 'A distribution board, wired and labelled', alt: 'An open distribution board with rows of breakers and neatly dressed cables' },
      { img: 'electrical/trays', caption: 'Cable trays across a ceiling', alt: 'Galvanised cable trays and conduits running across a concrete ceiling' },
      { img: 'electrical/riser', caption: 'An electrician at the main riser', alt: 'An electrician on a stepladder beside a bank of heavy cables and meters in a plant room' },
      { img: 'electrical/studwork', caption: 'Cabling through the studwork', alt: 'Coils of cable hanging from the ceiling between steel studs, ready for the walls' },
      { img: 'electrical/trays-ceiling', caption: 'Trays and conduits in a commercial space', alt: 'Cable trays, red pipework and lights fixed under a concrete ceiling' },
      { img: 'electrical/roof-isolators', caption: 'Isolators on the roof', alt: 'A row of grey isolator switches mounted on a roof upstand, with the sea behind' },
      { img: 'electrical/more-01', caption: 'Cable tray across a slab on site', alt: 'A galvanised cable tray with red cables laid across a concrete slab on site' },
      { img: 'electrical/more-02', caption: 'A distribution board, wired', alt: 'An open distribution board with blue and yellow cables dressed to the breakers' },
      { img: 'electrical/more-03', caption: 'A distribution board ready for testing', alt: 'An open distribution board with its main switch and labelled breakers' },
      { img: 'electrical/more-04', caption: 'Conduits along a ceiling', alt: 'Dozens of grey conduits running side by side along a ceiling' },
      { img: 'electrical/more-05', caption: 'First fix in the ceiling', alt: 'White conduits and cables fixed to a concrete ceiling above new steel studs' },
      { img: 'electrical/more-06', caption: 'Conduits dropping into the walls', alt: 'White conduits bending down from the ceiling into the wall frames' },
      { img: 'electrical/more-07', caption: 'First fix across a ceiling', alt: 'Conduits and junction boxes fixed across a concrete ceiling, beside windows' },
      { img: 'electrical/more-08', caption: 'Cables run down a wall', alt: 'Bundles of black cables clipped down a white wall' },
      { img: 'electrical/more-09', caption: 'Cables into the studwork', alt: 'Conduits and cables running down into a steel stud partition' },
      { img: 'electrical/more-10', caption: 'Ceiling first fix by the windows', alt: 'Conduits fixed along a concrete ceiling, above window frames' },
      { img: 'electrical/more-11', caption: 'A panel with its schedule', alt: 'A grey electrical panel with its circuit schedule fixed inside the door' },
      { img: 'electrical/more-12', caption: 'A labelled distribution board', alt: 'A closed grey distribution board with labelled breakers and warning stickers' },
      { img: 'electrical/more-13', caption: 'Testing a switch panel', alt: 'A hand opening the cover of a white switch panel set into a wall' },
      { img: 'electrical/more-14', caption: 'A three-phase board, wired', alt: 'An open board with dressed cables and a main isolator' },
      { img: 'electrical/more-15', caption: 'Cable trays under a slab', alt: 'Wide galvanised cable trays hung under a concrete slab, beside ductwork' },
      { img: 'electrical/more-16', caption: 'Trays above a store', alt: 'Cable trays and red pipework under a concrete ceiling, above a store' },
      { img: 'electrical/more-17', caption: 'Trays and sprinkler pipes', alt: 'Cable trays, red sprinkler pipes and conduits meeting at a ceiling corner' },
      { img: 'electrical/more-18', caption: 'Trays in a car park', alt: 'Cable trays and red pipes under the ceiling of a car park' },
      { img: 'electrical/more-19', caption: 'Parallel cable trays', alt: 'Parallel galvanised cable trays running along a ceiling with red pipes' },
      { img: 'electrical/more-20', caption: 'Trays and ducts in a basement', alt: 'Cable trays and ducts running across a basement ceiling, with lights' },
      { img: 'electrical/more-21', caption: 'The car park, lit', alt: 'An underground car park with lines of lights and cable trays along the ceiling' },
      { img: 'electrical/more-22', caption: 'A wide cable tray', alt: 'A wide perforated cable tray fixed under a concrete ceiling' },
      { img: 'electrical/more-23', caption: 'Temporary supply on site', alt: 'A temporary electrical supply and cables on a site, with an electrician at work' },
      { img: 'electrical/more-24', caption: 'Trays against the rock', alt: 'Cable trays running along a ceiling above exposed rock in a basement' },
      { img: 'electrical/more-25', caption: 'Main cables into a board', alt: 'Heavy black cables dropping into a distribution board on a concrete wall' },
      { img: 'electrical/more-26', caption: 'Cables pulled through a ceiling', alt: 'Cables looped down from a ceiling above a plywood wall' },
      { img: 'electrical/more-27', caption: 'Cables into the riser', alt: 'A bend of heavy black cables entering a riser in the ceiling' },
    ],
  },
  {
    id: 'pools',
    title: 'Swimming pools',
    text: 'Pools we have built, from communal pools by the marina to a rock pool in a garden and private infinity pools above the sea, with the plant rooms that run them.',
    photos: [
      { img: 'services/pools', caption: 'A private pool above the sea', alt: 'A tiled pool on a terrace with a glass balustrade, looking out over the sea' },
      { img: 'pools/pool-01', caption: 'A communal pool beside the marina', alt: 'A rectangular pool on a terrace with palms and the masts of the marina behind' },
      { img: 'pools/pool-02', caption: 'The marina pool from the corner', alt: 'A long pool with dark edging on a paved terrace, with apartments and palms around it' },
      { img: 'pools/pool-03', caption: 'The pool under the apartments', alt: 'A pool at the foot of an apartment block, with the sun behind' },
      { img: 'pools/pool-04', caption: 'The marina pool, the other way', alt: 'A pool beside apartment blocks, with the marina masts beyond' },
      { img: 'pools/pool-05', caption: 'Ladders and edging', alt: 'The end of a pool with steel ladders and dark tile edging, under the palms' },
      { img: 'pools/pool-06', caption: 'The plant room behind louvred doors', alt: 'Pool pipework, valves and a control unit inside a cupboard with louvred doors' },
      { img: 'pools/pool-07', caption: 'Filters and valves', alt: 'Large grey filter tanks and pipework with orange valve handles' },
      { img: 'pools/pool-08', caption: 'Pipework and controls', alt: 'Grey pipework with orange valves and a control box on a plant-room wall' },
      { img: 'pools/pool-09', caption: 'A rock pool in the garden', alt: 'A rock-edged pool set into a lawn, with the sea and mountains beyond' },
      { img: 'pools/pool-10', caption: 'The rock pool and the Strait', alt: 'A rock pool with a stone surround, looking out to the sea' },
      { img: 'pools/pool-11', caption: 'The rock pool from the lawn', alt: 'A rock pool with a waterfall wall, seen from the lawn' },
      { img: 'pools/pool-12', caption: 'The rock pool, jets running', alt: 'Water jets running in a rock-edged pool in a garden above the sea' },
      { img: 'pools/pool-13', caption: 'A curved communal pool', alt: 'A curved pool with stone paving, white houses and the Rock behind' },
      { img: 'pools/pool-14', caption: 'Steps into the curved pool', alt: 'Wide steps leading into a curved pool, with palms and houses around it' },
      { img: 'pools/pool-15', caption: 'A pool among the palms', alt: 'A long pool on a lawn under tall palms, with the coast beyond' },
      { img: 'pools/pool-16', caption: 'An infinity pool above the sea', alt: 'A green-tiled infinity pool on a terrace, with the sea below' },
      { img: 'pools/pool-17', caption: 'A lap pool looking over the bay', alt: 'A long blue lap pool running out towards the bay' },
      { img: 'pools/pool-18', caption: 'A pool control panel', alt: 'An open control panel with breakers, a controller and a variable-speed drive' },
      { img: 'pools/pool-19', caption: 'A plant-room cabinet', alt: 'A closed grey cabinet with a digital controller, in a plant room' },
      { img: 'pools/pool-20', caption: 'A pool plant room', alt: 'A plant room with a blue filter tank, grey pipework and red valves' },
      { img: 'pools/pool-21', caption: 'A pool shell under construction', alt: 'The concrete shell of a pool between new townhouses, with the sea behind' },
    ],
  },
];

/* further work without photographs on the site */
export const ALSO_BUILT: readonly string[] = ['The Island', 'The Sails', '1 Rosia Parade', 'Rock Cottage'];

/* more of our work, from the folders Ricardo sent on 1/12 and 3/12/2026 («Photos to website 1», «Photos for website 2» and 3).
   Each folder carries the project's name; none of these is in the company profile, so the text only says what the photographs show. */
export const MORE_WORK: readonly PhotoSet[] = [
  {
    id: 'beaulieu-house',
    title: 'Beaulieu House',
    text: 'A private house with an infinity pool looking out to sea, a grand staircase and a vaulted wine cellar.',
    photos: [
      { img: 'projects/beaulieu-house/pool-house', caption: 'The house and the pool', alt: 'A white house with arched doors behind a long pool lined with white sun loungers, with the hillside behind' },
      { img: 'projects/beaulieu-house/infinity-pool', caption: 'The infinity pool, looking out to sea', alt: 'An infinity pool edged in pale stone, running out towards the sea and the coast beyond' },
      { img: 'projects/beaulieu-house/garden-path', caption: 'The garden path', alt: 'A stone path through the garden under a large tree, leading to the house' },
      { img: 'projects/beaulieu-house/terrace', caption: 'A terrace under a louvred roof', alt: 'A terrace with a louvred roof and a wrought-iron balustrade, open to the sea' },
      { img: 'projects/beaulieu-house/staircase', caption: 'The main staircase', alt: 'A curved staircase with a black iron balustrade under a large chandelier' },
      { img: 'projects/beaulieu-house/bathroom', caption: 'The master bathroom', alt: 'A bathroom with a freestanding metal bath, a walk-in shower and a long vanity unit' },
      { img: 'projects/beaulieu-house/wine-cellar', caption: 'The wine cellar', alt: 'A wine cellar with a vaulted brick ceiling, brick columns and wine racks along the walls' },
      { img: 'projects/beaulieu-house/more-01', caption: 'The main staircase, from below', alt: 'A marble staircase with a black iron balustrade rising under a chandelier' },
      { img: 'projects/beaulieu-house/more-02', caption: 'A guest cloakroom', alt: 'A cloakroom with a wall-hung toilet, a vessel basin on a black counter and black tiles' },
      { img: 'projects/beaulieu-house/more-03', caption: 'The wine cellar, another view', alt: 'Wine racks under a vaulted brick ceiling, with lights set into the floor' },
    ],
  },
  {
    id: 'bourne-place',
    title: 'Bourne Place building',
    text: 'A period building on a Gibraltar street, from the worn facade to the restored one, with a new steel-framed floor built on its roof.',
    photos: [
      { img: 'projects/bourne-place/facade-after', caption: 'After · the restored facade', alt: 'A long yellow facade with dark green shutters and white mouldings, restored' },
      { img: 'projects/bourne-place/facade-before', caption: 'Before · the facade on the street', alt: 'The old facade on a narrow street, with worn render and broken windows' },
      { img: 'projects/bourne-place/window-before', caption: 'Before · a window opening', alt: 'An empty window opening in a weathered facade' },
      { img: 'projects/bourne-place/works-street', caption: 'During the works · from the street', alt: 'Workers in hi-vis vests in front of the building, with blocks, a mixer and scaffolding' },
      { img: 'projects/bourne-place/roof-steel', caption: 'During the works · new steel on the roof', alt: 'New steel beams and columns going up on the roof, with scaffolding along the edge' },
      { img: 'projects/bourne-place/top-floor', caption: 'During the works · the new top floor', alt: 'A worker cutting materials on the new top floor, under the new steel roof' },
      { img: 'projects/bourne-place/studwork', caption: 'During the works · walls and insulation', alt: 'A worker on a stepladder inside a room of steel studs with insulation boards between them' },
      { img: 'projects/bourne-place/arch-door', caption: 'After · the arched entrance', alt: 'A new white sectional door set in an arched opening with a white surround' },
      { img: 'projects/bourne-place/window-after', caption: 'After · a restored window', alt: 'A white window with dark green shutters and a grey sill on a white facade' },
      { img: 'projects/bourne-place/more-01', caption: 'During the works · steel inside the old walls', alt: 'New steel posts and beams inside the old building, with stripped walls behind' },
      { img: 'projects/bourne-place/more-02', caption: 'During the works · boarding the new top floor', alt: 'Workers on the new top floor laying boards over a membrane, under the new steel roof' },
    ],
  },
  {
    id: 'city-mill-lane',
    title: '3 City Mill Lane',
    text: 'The refurbishment of a corner building: the facade repainted with new shutters, and the rooms inside refitted with new kitchens, bathrooms and floors.',
    photos: [
      { img: 'projects/city-mill-lane/facade-after', caption: 'After · the refurbished facade', alt: 'A four-storey corner building with a pale grey facade and green shutters above shops' },
      { img: 'projects/city-mill-lane/more-02', caption: 'Inside · a slatted timber wall', alt: 'A slatted timber wall panel with switches set into it, above a white skirting' },
      { img: 'projects/city-mill-lane/more-03', caption: 'Inside · a finished bedroom', alt: 'A room with a sage-green wall, white skirting and timber-effect flooring' },
      { img: 'projects/city-mill-lane/facade-before', caption: 'Before · the corner building', alt: 'The same corner building before the works, with a peach facade and brown shutters' },
      { img: 'projects/city-mill-lane/works-lift', caption: 'During the works · a lift on the lane', alt: 'Workers on a scissor lift against the facade, on a narrow cobbled lane' },
      { img: 'projects/city-mill-lane/works-street', caption: 'During the works · from the street', alt: 'Workers in hi-vis vests and a red van in front of the building as the facade is painted' },
      { img: 'projects/city-mill-lane/side-after', caption: 'After · the side on the lane', alt: 'The repainted side of the building along a narrow lane' },
      { img: 'projects/city-mill-lane/kitchen', caption: 'Inside · a new kitchen under arched windows', alt: 'A white fitted kitchen with built-in ovens and two arched windows, with timber-effect flooring' },
      { img: 'projects/city-mill-lane/living', caption: 'Inside · a living room with a slatted wall', alt: 'A room with timber-effect flooring, a slatted timber wall and a glass door to a balcony' },
      { img: 'projects/city-mill-lane/galley', caption: 'Inside · a galley kitchen', alt: 'A narrow white kitchen with a sink and hob, leading to a glass door' },
      { img: 'projects/city-mill-lane/bathroom', caption: 'Inside · a new bathroom', alt: 'A bathroom with a bath, a toilet and a white vanity unit, with large grey floor tiles' },
      { img: 'projects/city-mill-lane/stairs', caption: 'Inside · the stairs', alt: 'A narrow staircase with dark treads between white walls' },
      { img: 'projects/city-mill-lane/more-01', caption: 'Before · the front on the street', alt: 'The building before the works, with a peach facade and brown shutters above the shops' },
    ],
  },
  {
    id: 'freemantle-house',
    title: 'Freemantle House',
    text: 'Contemporary homes with glass balconies and sliding doors, fitted kitchens and a courtyard garden, from the works to the finished rooms.',
    photos: [
      { img: 'projects/freemantle-house/terrace', caption: 'Finished · sliding doors to the terrace', alt: 'A white house with dark sliding glass doors and glass balconies along a paved terrace' },
      { img: 'projects/freemantle-house/more-01', caption: 'Finished · the side passage', alt: 'A narrow passage between white walls, paved with slabs set in gravel' },
      { img: 'projects/freemantle-house/more-02', caption: 'Finished · fitted kitchen units', alt: 'Grey shaker-style kitchen units with built-in ovens and plinth lights' },
      { img: 'projects/freemantle-house/more-03', caption: 'Finished · a room with a dark timber floor', alt: 'An empty room with a dark timber floor and tall glass doors to a balcony' },
      { img: 'projects/freemantle-house/works-front', caption: 'During the works · the front', alt: 'The front of a new house with glass balconies, with building materials on the ground' },
      { img: 'projects/freemantle-house/street', caption: 'From the street', alt: 'The new houses seen from the street, with a site hoarding in front' },
      { img: 'projects/freemantle-house/kitchen', caption: 'Finished · the kitchen', alt: 'A kitchen with dark grey units, an island and a polished marble floor' },
      { img: 'projects/freemantle-house/living', caption: 'Finished · the living room', alt: 'A bright living room with a polished floor and sliding doors to the terrace' },
      { img: 'projects/freemantle-house/pool-dusk', caption: 'Finished · the garden at dusk', alt: 'A raised planter, a lawn and a lit pool in the garden at dusk' },
      { img: 'projects/freemantle-house/works-planter', caption: 'During the works · a curved planter', alt: 'A curved planter being built in the courtyard, with paving around it' },
      { img: 'projects/freemantle-house/courtyard', caption: 'Finished · the courtyard', alt: 'A paved courtyard with an olive tree in a round white planter' },
      { img: 'projects/freemantle-house/more-04', caption: 'During the works · the garden going in', alt: 'A worker building a raised planter beside new artificial grass and paving' },
    ],
  },
];
