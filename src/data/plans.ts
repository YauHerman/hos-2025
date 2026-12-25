import {
  DOORS as PLAN_A_DOORS,
  FLAT_METADATA,
  ROOMS as PLAN_A_ROOMS,
  WALL_BOXES as PLAN_A_WALL_BOXES,
  type DoorSpec,
  type RoomSpec,
  type WallBoxSpec,
} from './flat15';
import { FURNITURE_ITEMS as PLAN_A_FURNITURE, type FurnitureItem } from './furniture';

export type PlanId = 'planA' | 'planB' | 'planC';

export interface PlanAreas {
  livingAndFoyerSqm: number;
  livingAndFoyerSqft: number;
  bedroom3Sqm: number;
  bedroom3Sqft: number;
  bedroom1Sqm: number;
  bedroom1Sqft: number;
  bedroom2Sqm: number;
  bedroom2Sqft: number;
  kitchenSqm: number;
  kitchenSqft: number;
  bathroomSqm: number;
  bathroomSqft: number;
  internalTotalSqm: number;
  internalTotalSqft: number;
  saleableEstSqm: number;
  saleableEstSqft: number;
}

export interface FlatPlanConfig {
  id: PlanId;
  shortLabel: string;
  name: string;
  subtitle: string;
  rooms: RoomSpec[];
  doors: DoorSpec[];
  wallBoxes: WallBoxSpec[];
  furniture: FurnitureItem[];
  areas: PlanAreas;
  floorPlanPng: string;
  downloadName: string;
}

const H = FLAT_METADATA.clearCeilingMm; // 2550 mm
const BASE_URL = import.meta.env?.BASE_URL ?? './';

// Shared structural envelope + kitchen/bath partitions (Plan B keeps them as 'partition', bath door 800mm & kitchen door 850mm)
const BASE_ENVELOPE_WALLS: WallBoxSpec[] = PLAN_A_WALL_BOXES.filter((w) => !w.id.startsWith('p-br')).map((w) => {
  if (w.id === 'p-bath-left-top') return { ...w, kind: 'partition', label: 'Bath Left Partition Nib (85mm)', y2: 2860 };
  if (w.id === 'p-bath-door-head') return { ...w, kind: 'partition', label: 'Bath Door Lintel (85mm)', y1: 2860 };
  if (w.id === 'p-kit-top-l') return { ...w, kind: 'partition', label: 'Kitchen Partition Left (85mm)', x2: 905 };
  if (w.id === 'p-kit-door-head') return { ...w, kind: 'partition', label: 'Kitchen Door Lintel (85mm)', x1: 905, x2: 1755 };
  if (w.kind === 'non_alterable') return { ...w, kind: 'partition', label: w.label.replace(' · Non-alterable', '') };
  return w;
});
// Shared non-bedroom doors (Entrance, Bathroom 800mm & Kitchen 850mm hinged wood for Plan B)
const BASE_DOORS: DoorSpec[] = PLAN_A_DOORS.slice(0, 3).map((d) => {
  if (d.id === 'door-bath') return { ...d, y1: 2860, y2: 3660, hingeY: 2860, widthMm: 800 };
  if (d.id === 'door-kitchen') {
    return {
      id: 'door-kitchen',
      name: 'Kitchen Fire-Rated Door',
      nameZh: '廚房門',
      wallAxis: 'x',
      x1: 905,
      y1: 4000,
      x2: 1755,
      y2: 4085,
      height: 2050,
      hingeX: 1755,
      hingeY: 4085,
      closedAngle: Math.PI,
      openDelta: -Math.PI * 0.48,
      widthMm: 850,
      thicknessMm: 42,
      defaultOpen: true,
      style: 'wood',
    };
  }
  return d;
});
// Shared Kitchen, Bathroom, and Foyer base rooms
const BASE_BATH = PLAN_A_ROOMS.find((r) => r.id === 'bathroom')!;
const BASE_KIT = PLAN_A_ROOMS.find((r) => r.id === 'kitchen')!;
const BASE_FOYER = PLAN_A_ROOMS.find((r) => r.id === 'foyer')!;

// ============================================================================
// PLAN A (Preserved stepped-wall 3-bedroom layout)
// ============================================================================
export const PLAN_A: FlatPlanConfig = {
  id: 'planA',
  shortLabel: 'Plan A',
  name: 'Plan A — Stepped Acoustic Layout',
  subtitle: 'Horizontal BR1 bunk against left wall + stepped BR2/BR3 acoustic seal',
  rooms: PLAN_A_ROOMS,
  doors: PLAN_A_DOORS,
  wallBoxes: PLAN_A_WALL_BOXES,
  furniture: PLAN_A_FURNITURE,
  areas: { ...FLAT_METADATA.areas },
  floorPlanPng: `${BASE_URL}flat15-floorplan-planA.png`,
  downloadName: 'WuiHeiCourt-BlockA-4F-Flat15-PlanA.png',
};

// ============================================================================
// PLAN B (BR1 76×198 + BR2 91×198 Hinged Door + BR3 122×198 Stepped West Wall)
// ============================================================================
const PLAN_B_WALLS: WallBoxSpec[] = [
  ...BASE_ENVELOPE_WALLS,

  // BR3 Stepped West Partition (X: 4550..4625) & Return Step to X: 4965..5040
  { id: 'pb-br3-west-top', label: 'BR3 West Partition Upper (75mm)', kind: 'partition', x1: 4550, y1: 250, x2: 4625, y2: 1080, zBottom: 0, zTop: H },
  { id: 'pb-br3-door-head', label: 'BR3 Sliding Door Lintel (75mm)', kind: 'partition', x1: 4550, y1: 1080, x2: 4625, y2: 1880, zBottom: 2050, zTop: H },
  { id: 'pb-br3-west-step-h', label: 'BR3 West Step Return (75mm)', kind: 'partition', x1: 4550, y1: 1880, x2: 5040, y2: 1955, zBottom: 0, zTop: H },

  // Continuous BR3-lower / BR2 / BR1 Vertical Axis (X: 4965..5040)
  { id: 'pb-br32-west-mid', label: 'BR3/BR2 West Pier (75mm)', kind: 'partition', x1: 4965, y1: 1955, x2: 5040, y2: 2345, zBottom: 0, zTop: H },
  { id: 'pb-br2-door-head', label: 'BR2 Hinged Door Lintel (75mm)', kind: 'partition', x1: 4965, y1: 2345, x2: 5040, y2: 2945, zBottom: 2050, zTop: H },
  { id: 'pb-br12-div', label: 'BR1 / BR2 Vertical Divider (75mm)', kind: 'partition', x1: 4965, y1: 2945, x2: 5040, y2: 4775, zBottom: 0, zTop: H },

  // Stepped Acoustic Divider between BR3 & BR2 (sealed into solid center pier Y: 2635..2900)
  { id: 'pb-br32-div-l', label: 'BR3 / BR2 Divider Left (75mm)', kind: 'partition', x1: 5040, y1: 2245, x2: 5755, y2: 2320, zBottom: 0, zTop: H },
  { id: 'pb-br32-step-v', label: 'BR3 / BR2 Step Vertical (75mm)', kind: 'partition', x1: 5680, y1: 2320, x2: 5755, y2: 2765, zBottom: 0, zTop: H },
  { id: 'pb-br32-div-r', label: 'BR3 / BR2 Divider Right into Pier (75mm)', kind: 'partition', x1: 5755, y1: 2690, x2: 6465, y2: 2765, zBottom: 0, zTop: H },

  // BR1 Top-Left Alcove Wall & Narrower Hinged Door Lintel (560mm)
  { id: 'pb-br1-alcove-top', label: 'BR1 Alcove North Wall (75mm)', kind: 'partition', x1: 3540, y1: 2690, x2: 4405, y2: 2765, zBottom: 0, zTop: H },
  { id: 'pb-br1-alcove-drop', label: 'BR1 Alcove East Wall (50mm)', kind: 'partition', x1: 4355, y1: 2765, x2: 4405, y2: 3145, zBottom: 0, zTop: H },
  { id: 'pb-br1-door-head', label: 'BR1 Door Lintel (75mm)', kind: 'partition', x1: 4405, y1: 3070, x2: 4965, y2: 3145, zBottom: 2050, zTop: H },
];

const PLAN_B_DOORS: DoorSpec[] = [
  ...BASE_DOORS,
  {
    id: 'door-br3',
    name: 'Bedroom 3 Sliding Door',
    nameZh: '睡房 3 玻璃趟門',
    wallAxis: 'y',
    x1: 4550,
    y1: 1080,
    x2: 4625,
    y2: 1880,
    height: 2050,
    hingeX: 4588,
    hingeY: 1080,
    closedAngle: Math.PI / 2,
    openDelta: 0,
    widthMm: 800,
    thicknessMm: 36,
    glazed: true,
    defaultOpen: true,
    style: 'clear_sliding',
    slideAxis: 'y',
    slideDeltaMm: -740,
  },
  {
    id: 'door-br2',
    name: 'Bedroom 2 Frosted Hinged Door',
    nameZh: '睡房 2 磨砂玻璃門',
    wallAxis: 'y',
    x1: 4965,
    y1: 2345,
    x2: 5040,
    y2: 2945,
    height: 2050,
    hingeX: 5040,
    hingeY: 2345,
    closedAngle: Math.PI / 2,
    openDelta: -Math.PI * 0.48,
    widthMm: 600,
    thicknessMm: 36,
    glazed: true,
    defaultOpen: true,
    style: 'frosted_hinged',
  },
  {
    id: 'door-br1',
    name: 'Bedroom 1 Frosted Door',
    nameZh: '睡房 1 磨砂玻璃門',
    wallAxis: 'x',
    x1: 4405,
    y1: 3070,
    x2: 4965,
    y2: 3145,
    height: 2050,
    hingeX: 4965,
    hingeY: 3145,
    closedAngle: Math.PI,
    openDelta: -Math.PI * 0.48,
    widthMm: 560,
    thicknessMm: 36,
    glazed: true,
    defaultOpen: true,
    style: 'frosted_hinged',
  },
];

const PLAN_B_ROOMS: RoomSpec[] = [
  {
    id: 'living',
    name: 'Living / Dining',
    nameZh: '客/飯廳',
    floorType: 'oak',
    rects: [
      { x1: 250, y1: 250, x2: 4550, y2: 1955 },
      { x1: 250, y1: 1955, x2: 4965, y2: 2690 },
      { x1: 4405, y1: 2690, x2: 4965, y2: 3070 },
    ],
    areaSqm: 11.01,
    areaSqft: 118.5,
    labelPos: { x: 2700, y: 1580 },
  },
  BASE_FOYER,
  {
    id: 'bedroom3',
    name: 'Bedroom 3 (Master)',
    nameZh: '睡房 3 (主人房)',
    floorType: 'oak',
    rects: [
      { x1: 4625, y1: 250, x2: 6415, y2: 1880 },
      { x1: 5040, y1: 1880, x2: 6415, y2: 2245 },
      { x1: 6415, y1: 450, x2: 6465, y2: 2610 },
      { x1: 5755, y1: 2245, x2: 6415, y2: 2690 },
    ],
    areaSqm: 3.82,
    areaSqft: 41.1,
    labelPos: { x: 4910, y: 1460 },
  },
  {
    id: 'bedroom2',
    name: 'Bedroom 2',
    nameZh: '睡房 2',
    floorType: 'oak',
    rects: [
      { x1: 5040, y1: 2320, x2: 5680, y2: 2765 },
      { x1: 5040, y1: 2765, x2: 6415, y2: 4775 },
      { x1: 6415, y1: 2870, x2: 6465, y2: 4575 },
    ],
    areaSqm: 3.13,
    areaSqft: 33.7,
    labelPos: { x: 5275, y: 3420 },
  },
  {
    id: 'bedroom1',
    name: 'Bedroom 1 (Loft)',
    nameZh: '睡房 1 (高架床)',
    floorType: 'oak',
    rects: [
      { x1: 3540, y1: 2765, x2: 4355, y2: 3145 },
      { x1: 3540, y1: 3145, x2: 4965, y2: 4775 },
    ],
    areaSqm: 2.63,
    areaSqft: 28.3,
    labelPos: { x: 4690, y: 4440 },
  },
  BASE_BATH,
  BASE_KIT,
];

const PLAN_B_FURNITURE: FurnitureItem[] = [
  // Foyer
  {
    id: 'pb-foyer-shoe',
    name: 'Full-Height Shoe & Display Cabinet',
    room: 'foyer',
    category: 'storage',
    x1: 255,
    y1: 420,
    x2: 635,
    y2: 2280,
    zBottom: 0,
    zTop: 2550,
    color: '#f1f5f9',
  },
  // Living / Dining
  {
    id: 'pb-living-sofa',
    name: '3-Seater Sofa (Top Wall)',
    room: 'living',
    category: 'sofa',
    x1: 2050,
    y1: 255,
    x2: 3950,
    y2: 1025,
    zBottom: 0,
    zTop: 780,
    color: '#c4b6a6',
  },
  {
    id: 'pb-living-display',
    name: 'Tall Glass Display Cabinet',
    room: 'living',
    category: 'storage',
    x1: 1900,
    y1: 2330,
    x2: 2260,
    y2: 2685,
    zBottom: 0,
    zTop: 2550,
    color: '#d6cfc4',
  },
  {
    id: 'pb-living-tv',
    name: 'TV Console & Wood-Slat Wall (Bath Wall)',
    room: 'living',
    category: 'storage',
    x1: 2260,
    y1: 2310,
    x2: 3950,
    y2: 2685,
    zBottom: 0,
    zTop: 420,
    color: '#f8fafc',
  },
  {
    id: 'pb-living-dining',
    name: 'Compact Dining Table + 2 Chairs',
    room: 'living',
    category: 'dining',
    x1: 950,
    y1: 1450,
    x2: 1670,
    y2: 2000,
    zBottom: 0,
    zTop: 740,
    color: '#f1f5f9',
  },
  // Bedroom 3 (Along Upper Windows: 1220 × 1980 mm Double Bed)
  {
    id: 'pb-br3-bed',
    name: 'Platform Double Bed (Along Upper Windows)',
    room: 'bedroom3',
    category: 'bed',
    x1: 5195,
    y1: 255,
    x2: 6415,
    y2: 2235,
    zBottom: 0,
    zTop: 580,
    color: '#e7e0d6',
    notes: '1,220 × 1,980 mm (4ft × 6.5ft)',
  },
  {
    id: 'pb-br3-wardrobe',
    name: 'Full-Height Wardrobe (South-Facing)',
    room: 'bedroom3',
    category: 'storage',
    x1: 4630,
    y1: 255,
    x2: 5185,
    y2: 855,
    zBottom: 0,
    zTop: 2550,
    color: '#f8fafc',
    notes: '555 × 600 × 2,550 mm',
  },
  {
    id: 'pb-br3-ac',
    name: 'Bedroom 3 Window A/C Unit',
    room: 'bedroom3',
    category: 'appliance',
    x1: 6440,
    y1: 500,
    x2: 6680,
    y2: 1080,
    zBottom: 1880,
    zTop: 2230,
    color: '#e2e8f0',
  },
  // Bedroom 2 (Along Lower Windows: 910 × 1980 mm Bed)
  {
    id: 'pb-br2-bed',
    name: 'Raised Storage Platform Bed (Along Windows)',
    room: 'bedroom2',
    category: 'bed',
    x1: 5505,
    y1: 2785,
    x2: 6415,
    y2: 4765,
    zBottom: 0,
    zTop: 540,
    color: '#e5c2be',
    notes: '910 × 1,980 mm (3ft × 6.5ft)',
  },
  {
    id: 'pb-br2-desk',
    name: 'Compact Bedside Desk',
    room: 'bedroom2',
    category: 'desk',
    x1: 5045,
    y1: 4000,
    x2: 5495,
    y2: 4760,
    zBottom: 0,
    zTop: 740,
    color: '#f8fafc',
    notes: '450 × 760 × 740 mm',
  },
  {
    id: 'pb-br2-shelf',
    name: 'Upper Wall Shelving Unit (Above Desk)',
    room: 'bedroom2',
    category: 'storage',
    x1: 5045,
    y1: 4000,
    x2: 5305,
    y2: 4760,
    zBottom: 1250,
    zTop: 2400,
    color: '#f8fafc',
  },
  {
    id: 'pb-br2-ac',
    name: 'Bedroom 2 Window A/C Unit',
    room: 'bedroom2',
    category: 'appliance',
    x1: 6440,
    y1: 2920,
    x2: 6680,
    y2: 3440,
    zBottom: 1880,
    zTop: 2230,
    color: '#e2e8f0',
  },
  // Bedroom 1 (Rotated 90° Vertical Bunk / Loft: 760 × 1980 mm)
  {
    id: 'pb-br1-loft',
    name: 'Upper Loft / Bunk Bed (Rotated 90° Against Left Wall)',
    room: 'bedroom1',
    category: 'bed',
    x1: 3545,
    y1: 2785,
    x2: 4305,
    y2: 4765,
    zBottom: 1480,
    zTop: 2000,
    color: '#f5f0e6',
    notes: '760 × 1,980 mm (2.5ft × 6.5ft) vertical bunk deck',
  },
  {
    id: 'pb-br1-ladder',
    name: '5-Step Loft Ladder',
    room: 'bedroom1',
    category: 'decor',
    x1: 4270,
    y1: 3920,
    x2: 4350,
    y2: 4300,
    zBottom: 0,
    zTop: 1580,
    color: '#f5f0e6',
  },
  {
    id: 'pb-br1-desk',
    name: 'Under-Loft Study Desk',
    room: 'bedroom1',
    category: 'desk',
    x1: 3550,
    y1: 3520,
    x2: 4070,
    y2: 4760,
    zBottom: 0,
    zTop: 740,
    color: '#f8fafc',
    notes: '520 × 1,240 mm',
  },
  {
    id: 'pb-br1-wardrobe',
    name: 'Under-Loft 2-Door Wardrobe',
    room: 'bedroom1',
    category: 'storage',
    x1: 3550,
    y1: 2785,
    x2: 4070,
    y2: 3500,
    zBottom: 0,
    zTop: 1480,
    color: '#f8fafc',
    notes: '520 × 715 × 1,480 mm',
  },
  // Kitchen & Bathroom
  ...PLAN_A_FURNITURE.filter((f) => f.room === 'kitchen' || f.room === 'bathroom'),
];

export const PLAN_B: FlatPlanConfig = {
  id: 'planB',
  shortLabel: 'Plan B',
  name: 'Plan B — Rotated BR1 Bunk & Aligned 3-Door Hub',
  subtitle: 'BR1 76×198 · BR2 91×198 (hinged door) · BR3 122×198 (stepped west wall X: 4,550)',
  rooms: PLAN_B_ROOMS,
  doors: PLAN_B_DOORS,
  wallBoxes: PLAN_B_WALLS,
  furniture: PLAN_B_FURNITURE,
  areas: {
    livingAndFoyerSqm: 13.17,
    livingAndFoyerSqft: 141.8,
    bedroom3Sqm: 3.82,
    bedroom3Sqft: 41.1,
    bedroom1Sqm: 2.63,
    bedroom1Sqft: 28.3,
    bedroom2Sqm: 3.13,
    bedroom2Sqft: 33.7,
    kitchenSqm: 3.28,
    kitchenSqft: 35.3,
    bathroomSqm: 2.94,
    bathroomSqft: 31.6,
    internalTotalSqm: 28.97,
    internalTotalSqft: 311.8,
    saleableEstSqm: 35.6,
    saleableEstSqft: 383,
  },
  floorPlanPng: `${BASE_URL}flat15-floorplan-planB.png`,
  downloadName: 'WuiHeiCourt-BlockA-4F-Flat15-PlanB.png',
};

const PLAN_C_FURNITURE: FurnitureItem[] = [
  ...PLAN_A_FURNITURE.filter(
    (f) =>
      f.id !== 'foyer-shoe-cabinet' &&
      f.id !== 'foyer-road-bike-bay' &&
      f.id !== 'foyer-bissa-shoe-cabinet' &&
      f.id !== 'living-dining-table' &&
      f.id !== 'living-air-purifier' &&
      f.id !== 'living-soundbar-shelf' &&
      f.id !== 'living-cab1-wardrobe' &&
      f.id !== 'living-cab2-desk' &&
      f.id !== 'living-tv-console' &&
      f.id !== 'living-yamaha-p125' &&
      f.id !== 'living-switch2' &&
      f.id !== 'living-sofa' &&
      f.id !== 'living-split-ac' &&
      f.id !== 'living-q950t-subwoofer'
  ),
  {
    id: 'foyer-shoe-cabinet',
    name: 'Display & Coffee-Bar Sideboard (H75 Tall Doors + H20 Drawers + H55 Niche + D44 Walnut Bands)',
    room: 'foyer',
    category: 'storage',
    x1: 255,
    y1: 255,
    x2: 755,
    y2: 1310,
    zBottom: 0,
    zTop: 2550,
    color: '#eae4d8',
    notes: '1,055 W × 500/440 D × 2,550 H mm: 2 tall bottom doors (Z:0–750) + 2 drawers (Z:750–950) + open coffee niche (Z:950–1,500) + D440 lift-door walnut band (Z:1,500–1,750) + D440 2-hinged-door walnut band (Z:1,750–2,070) + D500 overhead (Z:2,070–2,550)',
  },
  {
    id: 'foyer-road-bike-bay',
    name: 'Vertical Pinarello Dogma F12 Rim Brake (BoB) Bay + Overhead Cabinet',
    room: 'foyer',
    category: 'storage',
    x1: 255,
    y1: 1325,
    x2: 755,
    y2: 2420,
    zBottom: 160,
    zTop: 2070,
    color: '#e2e8f0',
    notes: '500 × 1,095 mm bay elevated +160 mm w/ R=80 mm rounded SE slipper cover deck + 40 cm walnut wheel cover (Y:1325–1725) + Dogma F12 + overhead cabinet (Z:2,070–2,550, R=80 mm SE)',
  },
  {
    id: 'foyer-pax-shoe-cabinet',
    name: 'Full-Height Divided Shoe Cabinet (64×38×255 cm, Double Wood Doors)',
    room: 'foyer',
    category: 'storage',
    x1: 1520,
    y1: 2320,
    x2: 1900,
    y2: 2960,
    zBottom: 0,
    zTop: 2550,
    color: '#c49268',
    notes: '640 W × 380 D × 2,550 H mm full-ceiling cabinet aligned north with TV/study cabinet (Y=2320), clad on all exterior sides in fluted honey-oak matching the TV feature wall w/ R=60 mm curved fluted entrance-facing corners, split into lower & upper sections with double hinged doors',
  },
  {
    id: 'living-dining-table',
    name: 'IKEA ÅLHULT Dining Table + 4 Chairs (Expanded Spacing)',
    room: 'living',
    category: 'dining',
    x1: 1265,
    y1: 255,
    x2: 2065,
    y2: 1455,
    zBottom: 0,
    zTop: 750,
    color: '#c99d6e',
    notes: '800 × 1,200 mm (extends to 1,700 mm) centered at X=1,665 mm with 60 mm chair-to-table gaps on both sides',
  },
  {
    id: 'living-sofa',
    name: 'IKEA TÖRNSBORG 2-Seat Sofa-Bed (Aligned w/ TV)',
    room: 'living',
    category: 'sofa',
    x1: 2580,
    y1: 255,
    x2: 4120,
    y2: 1205,
    zBottom: 0,
    zTop: 820,
    color: '#c4b6a6',
    notes: '1,540 × 950 × 820 mm folded aligned dead-on with 55" LG CX TV & Q950T soundbar at X=3,350 mm',
  },
  {
    id: 'living-split-ac',
    name: 'Living Room Split-Type Air Conditioner',
    room: 'living',
    category: 'appliance',
    x1: 2900,
    y1: 252,
    x2: 3800,
    y2: 467,
    zBottom: 2145,
    zTop: 2440,
    color: '#f4f4f0',
    notes: '900 × 215 × 295 mm wall-mounted split A/C centered above TV-aligned sofa',
  },
  {
    id: 'living-q950t-subwoofer',
    name: 'Samsung HW-Q950T Wireless Subwoofer (Between Sofa & Wardrobe)',
    room: 'living',
    category: 'appliance',
    x1: 4152,
    y1: 270,
    x2: 4362,
    y2: 673,
    zBottom: 0,
    zTop: 403,
    color: '#1e293b',
    notes: '210 × 403 × 403 mm subwoofer centered between TV-aligned sofa (X=4120) and 60×50 wardrobe (X=4395)',
  },
  {
    id: 'living-tv-console',
    name: 'Raised TV Cabinet (H76 × D37 cm) + Direct Soundbar & Top Piano Drawer',
    room: 'living',
    category: 'storage',
    x1: 1900,
    y1: 2320,
    x2: 4020,
    y2: 2690,
    zBottom: 0,
    zTop: 760,
    color: '#f8fafc',
    notes: '2,120 × 370 × 760 mm raised TV cabinet with Q950T soundbar directly on top + raised 55" LG CX OLED (X_center=3,350)',
  },
  {
    id: 'living-yamaha-p125',
    name: 'Yamaha P-125 Digital Piano (Top TV Cabinet Pull-Out Drawer)',
    room: 'living',
    category: 'decor',
    x1: 2662,
    y1: 2335,
    x2: 4018,
    y2: 2655,
    zBottom: 548,
    zTop: 740,
    color: '#14161b',
    notes: 'Yamaha P-125 (1,326 × 295 × 166 mm) aligned opposite sofa inside top half-hidden drawer of TV cabinet, opening North',
  },
  {
    id: 'living-tv-boardgame-cabinet',
    name: '50cm Open Study Area + Wall-Mounted Board-Game Cabinet',
    room: 'living',
    category: 'storage',
    x1: 1900,
    y1: 2320,
    x2: 2400,
    y2: 2690,
    zBottom: 0,
    zTop: 2550,
    color: '#c99d6e',
    notes: '500 × 370 × 2,550 mm: 3 bottom drawers (Z:34–636) + pull-out KB/mouse drawer (Z:645–738) + open study niche w/ laptop & 2 floating shelves (Z:1090 Switch 2/mug, Z:1400 books/decor) + wall-mounted wood board-game cab (Z:1700–2550, above 55" LG CX TV)',
  },
  {
    id: 'living-switch2',
    name: 'Nintendo Switch 2 (Docked on Lower Floating Shelf)',
    room: 'living',
    category: 'appliance',
    x1: 1938,
    y1: 2450,
    x2: 2210,
    y2: 2520,
    zBottom: 1110,
    zTop: 1226,
    color: '#1e293b',
    notes: 'Nintendo Switch 2 console + dock on lower floating open shelf (Z=1090) inside open study niche',
  },
  {
    id: 'living-zonew-wardrobe',
    name: 'Zone W — Full-Height Wardrobe (60 × 50 cm)',
    room: 'living',
    category: 'storage',
    x1: 4395,
    y1: 255,
    x2: 4995,
    y2: 755,
    zBottom: 0,
    zTop: 2550,
    color: '#f1ede5',
    notes: '600 × 500 × 2,550 mm full-height double-door wardrobe flush next to Bedroom 3',
  },
  {
    id: 'br1-window-curtain',
    name: 'Bedroom 1 Window Curtains (Interactive)',
    room: 'bedroom1',
    category: 'decor',
    x1: 4385,
    y1: 4795,
    x2: 4845,
    y2: 4855,
    zBottom: 1112,
    zTop: 2198,
    color: '#ede6da',
    notes: 'Double pleated linen curtains inside south window reveal (click in 3D to open/close)',
  },
  {
    id: 'br2-window-curtain',
    name: 'Bedroom 2 Window Curtains (Interactive)',
    room: 'bedroom2',
    category: 'decor',
    x1: 6398,
    y1: 2872,
    x2: 6456,
    y2: 4572,
    zBottom: 585,
    zTop: 2548,
    color: '#ede6da',
    notes: 'Double pleated ceiling-mounted linen curtains along east window wall (click in 3D to open/close)',
  },
  {
    id: 'br3-window-curtain',
    name: 'Bedroom 3 Window Curtains (Interactive)',
    room: 'bedroom3',
    category: 'decor',
    x1: 6398,
    y1: 455,
    x2: 6456,
    y2: 2605,
    zBottom: 590,
    zTop: 2548,
    color: '#ede6da',
    notes: 'Double pleated ceiling-mounted linen curtains along east window wall (click in 3D to open/close)',
  },
  {
    id: 'br3-door-curtain',
    name: 'Bedroom 3 Sliding-Door Privacy Curtains (Interactive)',
    room: 'bedroom3',
    category: 'decor',
    x1: 5188,
    y1: 258,
    x2: 5236,
    y2: 2158,
    zBottom: 360,
    zTop: 2548,
    color: '#ede6da',
    notes: 'Full-height pleated linen privacy curtains in 65 mm pocket between 3-section sliding door and bed',
  },
];

export const PLAN_C: FlatPlanConfig = {
  id: 'planC',
  shortLabel: 'Plan C',
  name: 'Plan C — Daylight Glass Wall + Piano TV Console + 50cm Study/Game Cab',
  subtitle: '64×38 full-height wood shoe cab · sub between sofa & 60×50 wardrobe · expanded dining · TV-aligned sofa · curtains',
  rooms: PLAN_A_ROOMS,
  doors: PLAN_A_DOORS,
  wallBoxes: PLAN_A_WALL_BOXES,
  furniture: PLAN_C_FURNITURE,
  areas: { ...FLAT_METADATA.areas },
  floorPlanPng: `${BASE_URL}flat15-floorplan-planC.png`,
  downloadName: 'WuiHeiCourt-BlockA-4F-Flat15-PlanC.png',
};

export const PLANS: Record<PlanId, FlatPlanConfig> = {
  planA: PLAN_A,
  planB: PLAN_B,
  planC: PLAN_C,
};

export function getPlanConfig(planId: PlanId): FlatPlanConfig {
  return PLANS[planId];
}
