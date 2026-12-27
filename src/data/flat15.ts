/**
 * Single Source of Truth for Wui Hei Court (匯熙苑) Block A, 4/F Flat 15
 * Structural envelope & envelope openings: Sales Booklet Page 6 (Block A Typical Floor Plan, 3/F - 16/F)
 * 3-Bedroom interior partition & Noble Design furniture layout adapted from:
 * https://www.youtube.com/shorts/rZtyYT4WBcA
 *
 * Coordinate System (millimeters, top-down orthogonal plan):
 *   Origin (0, 0): Outer top-left structural corner
 *     - X = 0 is the outer corridor face of the living/foyer wall
 *     - Y = 0 is the outer face of the top wall (shared with Elec. Meter Room / Flat 14)
 *   +X: Right toward the main exterior facade (faces ESE, 120°)
 *   +Y: Down toward Flat 16 (faces SSW, 210°)
 *   +Z: Vertical height from finished floor level (0 mm to 2550 mm clear ceiling)
 *   True North: 330° (30° counter-clockwise from -Y)
 */

export type WallKind = 'structural' | 'non_alterable' | 'partition' | 'party';

export interface WallBoxSpec {
  id: string;
  label: string;
  kind: WallKind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  zBottom: number;
  zTop: number;
  finish?: 'plaster' | 'bath_tile' | 'kitchen_tile' | 'exterior' | 'wood';
}

export type DoorStyle =
  | 'wood'
  | 'entrance'
  | 'frosted_hinged'
  | 'clear_sliding'
  | 'frosted_sliding'
  | 'kitchen_sliding'
  | 'triple_sliding';

export interface DoorSpec {
  id: string;
  name: string;
  nameZh: string;
  wallAxis: 'x' | 'y';
  /** Opening bounds in mm */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  zBottom?: number;
  height: number;
  /** Hinge pivot point in mm (for hinged doors) */
  hingeX: number;
  hingeY: number;
  closedAngle: number;
  openDelta: number;
  widthMm: number;
  thicknessMm: number;
  glazed?: boolean;
  defaultOpen?: boolean;
  style?: DoorStyle;
  /** Sliding door motion parameters */
  slideAxis?: 'x' | 'y';
  slideDeltaMm?: number;
}

export type WindowLayout = 'standard' | 'hos_casement' | 'hos_ac_fixed' | 'hos_kitchen';

export interface WindowSpec {
  id: string;
  name: string;
  orientation: 'east' | 'south';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  sillHeight: number;
  headHeight: number;
  panels: number;
  frosted?: boolean;
  hasTransom?: boolean;
  layout?: WindowLayout;
  lowerTransomZ?: number;
  upperTransomZ?: number;
  handleSide?: 'casement_left' | 'casement_right';
  /** True for upper A/C pane sitting above a solid wall or spandrel band */
  highTransomOnly?: boolean;
}

export interface RoomSpec {
  id:
    | 'living'
    | 'foyer'
    | 'kitchen'
    | 'bathroom'
    | 'bedroom1'
    | 'bedroom2'
    | 'bedroom3';
  name: string;
  nameZh: string;
  floorType: 'oak' | 'tile_kitchen' | 'tile_bath';
  rects: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  areaSqm: number;
  areaSqft: number;
  labelPos: { x: number; y: number };
}

export interface ExteriorFeatureSpec {
  id: string;
  label: string;
  kind: 'fin' | 'ac_hood';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  zBottom: number;
  zTop: number;
}

export const FLAT_METADATA = {
  development: '匯熙苑',
  developmentZh: '匯熙苑',
  block: 'A座',
  blockZh: 'A座',
  floor: '4樓',
  flatNumber: '15室',
  flatNumberZh: '15室',
  sourceRef: '售樓簡介第 6 頁 · 三房間隔（現代木系風格）',
  floorToFloorMm: 2750,
  slabThicknessMm: 200,
  clearCeilingMm: 2550,
  facadeBearingDeg: 120,
  northAngleOnPlanDeg: -30,
  boundsMm: {
    minX: 0,
    maxX: 7330,
    minY: 0,
    maxY: 6250,
    centerX: 3350,
    centerY: 2950,
  },
  areas: {
    livingAndFoyerSqm: 13.93,
    livingAndFoyerSqft: 149.9,
    bedroom3Sqm: 3.01,
    bedroom3Sqft: 32.4,
    bedroom1Sqm: 2.93,
    bedroom1Sqft: 31.5,
    bedroom2Sqm: 3.06,
    bedroom2Sqft: 33.0,
    kitchenSqm: 3.28,
    kitchenSqft: 35.3,
    bathroomSqm: 2.94,
    bathroomSqft: 31.6,
    internalTotalSqm: 29.15,
    internalTotalSqft: 313.8,
    saleableEstSqm: 35.6,
    saleableEstSqft: 383,
  },
} as const;

const H = FLAT_METADATA.clearCeilingMm; // 2550 mm

export const ROOMS: RoomSpec[] = [
  {
    id: 'living',
    name: '客／飯廳',
    nameZh: '客／飯廳',
    floorType: 'oak',
    rects: [
      { x1: 250, y1: 250, x2: 5000, y2: 2165 },
      { x1: 250, y1: 2165, x2: 4750, y2: 2690 },
      // Hallway to BR1 & BR2
      { x1: 3540, y1: 2690, x2: 4750, y2: 2950 },
    ],
    areaSqm: 11.77,
    areaSqft: 126.7,
    labelPos: { x: 3350, y: 1650 },
  },
  {
    id: 'foyer',
    name: '玄關',
    nameZh: '玄關',
    floorType: 'oak',
    rects: [{ x1: 250, y1: 2690, x2: 1900, y2: 4000 }],
    areaSqm: 2.16,
    areaSqft: 23.3,
    labelPos: { x: 1075, y: 3360 },
  },
  {
    id: 'bedroom3',
    name: '睡房 3（主人房）',
    nameZh: '睡房 3（主人房）',
    floorType: 'oak',
    rects: [
      { x1: 5000, y1: 250, x2: 6415, y2: 2165 },
      { x1: 6415, y1: 450, x2: 6465, y2: 2610 },
      { x1: 6110, y1: 2165, x2: 6415, y2: 2780 },
    ],
    areaSqm: 3.01,
    areaSqft: 32.4,
    labelPos: { x: 5805, y: 980 },
  },
  {
    id: 'bedroom2',
    name: '睡房 2',
    nameZh: '睡房 2',
    floorType: 'oak',
    rects: [
      { x1: 4825, y1: 2240, x2: 5535, y2: 3620 },
      { x1: 5535, y1: 2240, x2: 6035, y2: 2855 },
      { x1: 5535, y1: 2855, x2: 6415, y2: 4775 },
      { x1: 6415, y1: 2870, x2: 6465, y2: 4575 },
    ],
    areaSqm: 3.06,
    areaSqft: 33.0,
    labelPos: { x: 5180, y: 3250 },
  },
  {
    id: 'bedroom1',
    name: '睡房 1（高架床）',
    nameZh: '睡房 1（高架床）',
    floorType: 'oak',
    rects: [
      { x1: 3540, y1: 3025, x2: 4750, y2: 3695 },
      { x1: 3540, y1: 3695, x2: 5500, y2: 4775 },
    ],
    areaSqm: 2.93,
    areaSqft: 31.5,
    labelPos: { x: 4085, y: 3330 },
  },
  {
    id: 'bathroom',
    name: '浴室',
    nameZh: '浴室',
    floorType: 'tile_bath',
    rects: [{ x1: 1985, y1: 2775, x2: 3455, y2: 4775 }],
    areaSqm: 2.94,
    areaSqft: 31.6,
    labelPos: { x: 2720, y: 3420 },
  },
  {
    id: 'kitchen',
    name: '廚房',
    nameZh: '廚房',
    floorType: 'tile_kitchen',
    rects: [
      { x1: 225, y1: 4085, x2: 1755, y2: 5320 },
      { x1: 225, y1: 5320, x2: 1900, y2: 6150 },
    ],
    areaSqm: 3.28,
    areaSqft: 35.3,
    labelPos: { x: 1000, y: 4950 },
  },
];

export const DOORS: DoorSpec[] = [
  {
    id: 'door-entrance',
    name: '大門',
    nameZh: '大門',
    wallAxis: 'y',
    x1: 0,
    y1: 2440,
    x2: 250,
    y2: 3340,
    height: 2100,
    hingeX: 250,
    hingeY: 3340,
    closedAngle: -Math.PI / 2,
    openDelta: Math.PI * 0.48,
    widthMm: 900,
    thicknessMm: 45,
    defaultOpen: false,
    style: 'entrance',
  },
  {
    id: 'door-bath',
    name: '浴室門',
    nameZh: '浴室門',
    wallAxis: 'y',
    x1: 1900,
    y1: 3010,
    x2: 1985,
    y2: 3660,
    height: 2050,
    hingeX: 1985,
    hingeY: 3010,
    closedAngle: Math.PI / 2,
    openDelta: -Math.PI * 0.48,
    widthMm: 650,
    thicknessMm: 38,
    defaultOpen: true,
    style: 'wood',
  },
  {
    id: 'door-kitchen',
    name: '廚房玻璃趟門',
    nameZh: '廚房玻璃趟門',
    wallAxis: 'x',
    x1: 1035,
    y1: 4000,
    x2: 1755,
    y2: 4085,
    height: 2050,
    hingeX: 1035,
    hingeY: 4042,
    closedAngle: 0,
    openDelta: 0,
    widthMm: 720,
    thicknessMm: 34,
    glazed: true,
    defaultOpen: false,
    style: 'clear_sliding',
    slideAxis: 'x',
    slideDeltaMm: -720,
  },
  {
    id: 'door-br3',
    name: '睡房 3 三扇玻璃趟門',
    nameZh: '睡房 3 三趟玻璃門',
    wallAxis: 'y',
    x1: 5005,
    y1: 250,
    x2: 5180,
    y2: 2165,
    zBottom: 350,
    height: 2200,
    hingeX: 5151,
    hingeY: 1493,
    closedAngle: Math.PI / 2,
    openDelta: 0,
    widthMm: 1915,
    thicknessMm: 52,
    glazed: true,
    defaultOpen: false,
    style: 'triple_sliding',
    slideAxis: 'y',
    slideDeltaMm: -1225,
  },
  {
    id: 'door-br2',
    name: '睡房 2 磨砂玻璃門',
    nameZh: '睡房 2 磨砂玻璃門',
    wallAxis: 'y',
    x1: 4750,
    y1: 2270,
    x2: 4825,
    y2: 2920,
    height: 2050,
    hingeX: 4825,
    hingeY: 2270,
    closedAngle: Math.PI / 2,
    openDelta: -Math.PI * 0.48,
    widthMm: 650,
    thicknessMm: 36,
    glazed: true,
    defaultOpen: true,
    style: 'frosted_hinged',
  },
  {
    id: 'door-br1',
    name: '睡房 1 磨砂玻璃門',
    nameZh: '睡房 1 磨砂玻璃門',
    wallAxis: 'x',
    x1: 4030,
    y1: 2950,
    x2: 4680,
    y2: 3025,
    height: 2050,
    hingeX: 4680,
    hingeY: 3025,
    closedAngle: Math.PI,
    openDelta: -Math.PI * 0.48,
    widthMm: 650,
    thicknessMm: 36,
    glazed: true,
    defaultOpen: true,
    style: 'frosted_hinged',
  },
];

export const WINDOWS: WindowSpec[] = [
  {
    id: 'win-br3-ac-upper',
    name: 'Bedroom 3 A/C Upper Fixed Window',
    orientation: 'east',
    x1: 6465,
    y1: 450,
    x2: 6615,
    y2: 1150,
    sillHeight: 1880,
    headHeight: 2350,
    panels: 1,
    layout: 'hos_ac_fixed',
    highTransomOnly: true,
  },
  {
    id: 'win-br3-ac-lower',
    name: 'Bedroom 3 A/C Lower Fixed Window',
    orientation: 'east',
    x1: 6465,
    y1: 450,
    x2: 6615,
    y2: 1150,
    sillHeight: 900,
    headHeight: 1660,
    panels: 1,
    layout: 'hos_ac_fixed',
  },
  {
    id: 'win-br3-main',
    name: 'Bedroom 3 Main Casement Window',
    orientation: 'east',
    x1: 6465,
    y1: 1150,
    x2: 6615,
    y2: 2610,
    sillHeight: 900,
    headHeight: 2350,
    panels: 2,
    hasTransom: true,
    layout: 'hos_casement',
    lowerTransomZ: 1180,
    upperTransomZ: 1950,
  },
  {
    id: 'win-br2-main',
    name: 'Bedroom 2 Main Casement Window',
    orientation: 'east',
    x1: 6465,
    y1: 2870,
    x2: 6615,
    y2: 3830,
    sillHeight: 900,
    headHeight: 2350,
    panels: 2,
    hasTransom: true,
    layout: 'hos_casement',
    lowerTransomZ: 1180,
    upperTransomZ: 1950,
  },
  {
    id: 'win-br2-ac-upper',
    name: 'Bedroom 2 A/C Upper Fixed Window',
    orientation: 'east',
    x1: 6465,
    y1: 3830,
    x2: 6615,
    y2: 4575,
    sillHeight: 1880,
    headHeight: 2350,
    panels: 1,
    layout: 'hos_ac_fixed',
    highTransomOnly: true,
  },
  {
    id: 'win-living-south',
    name: 'Bedroom 1 Lightwell Window',
    orientation: 'south',
    x1: 4380,
    y1: 4775,
    x2: 4850,
    y2: 5025,
    sillHeight: 950,
    headHeight: 2350,
    panels: 1,
    hasTransom: true,
    layout: 'hos_casement',
    lowerTransomZ: 1210,
    upperTransomZ: 1950,
  },
  {
    id: 'win-bath',
    name: 'Bathroom Window',
    orientation: 'south',
    x1: 2955,
    y1: 4775,
    x2: 3440,
    y2: 5025,
    sillHeight: 1050,
    headHeight: 2350,
    panels: 1,
    frosted: true,
    hasTransom: true,
    layout: 'hos_casement',
    lowerTransomZ: 1330,
    upperTransomZ: 2060,
    handleSide: 'casement_right',
  },
  {
    id: 'win-kitchen',
    name: 'Kitchen Lightwell Window',
    orientation: 'east',
    x1: 1900,
    y1: 5320,
    x2: 2050,
    y2: 6115,
    sillHeight: 1000,
    headHeight: 2350,
    panels: 2,
    frosted: false,
    hasTransom: true,
    layout: 'hos_kitchen',
    lowerTransomZ: 1280,
    upperTransomZ: 2060,
  },
];

export const WALL_BOXES: WallBoxSpec[] = [
  // 1. TOP STRUCTURAL WALL (250mm thick, Y: 0..250, X: 0..6615)
  { id: 'w-top', label: 'Top Party/Meter Wall (250mm)', kind: 'structural', x1: 0, y1: 0, x2: 6615, y2: 250, zBottom: 0, zTop: H },

  // 2. LEFT CORRIDOR STRUCTURAL WALL — Living & Foyer (250mm thick)
  { id: 'w-left-upper', label: 'Corridor Wall Upper (250mm)', kind: 'structural', x1: 0, y1: 250, x2: 250, y2: 2440, zBottom: 0, zTop: H },
  { id: 'w-left-door-lintel', label: 'Entrance Lintel', kind: 'structural', x1: 0, y1: 2440, x2: 250, y2: 3340, zBottom: 2100, zTop: H },
  { id: 'w-left-mid', label: 'Corridor Wall Mid (250mm)', kind: 'structural', x1: 0, y1: 3340, x2: 250, y2: 4085, zBottom: 0, zTop: H },

  // 3. LEFT CORRIDOR STRUCTURAL WALL — Kitchen (225mm thick)
  { id: 'w-left-kit', label: 'Corridor Wall Kitchen (225mm)', kind: 'structural', x1: 0, y1: 4085, x2: 225, y2: 6150, zBottom: 0, zTop: H, finish: 'kitchen_tile' },

  // 4. BOTTOM KITCHEN PARTY WALL (100mm shared with Flat 16)
  { id: 'w-bot-kit', label: 'Flat 16 Party Wall (100mm)', kind: 'party', x1: 0, y1: 6150, x2: 2050, y2: 6250, zBottom: 0, zTop: H, finish: 'kitchen_tile' },

  // 5. KITCHEN RIGHT EXTERIOR WALL (295mm structural pier above window + 150mm window wall)
  { id: 'w-kit-ext-top', label: 'Kitchen/Bath Structural Pier (295mm)', kind: 'structural', x1: 1755, y1: 4775, x2: 2050, y2: 5320, zBottom: 0, zTop: H, finish: 'kitchen_tile' },
  { id: 'w-kit-ext-sill', label: 'Kitchen Window Sill', kind: 'structural', x1: 1900, y1: 5320, x2: 2050, y2: 6115, zBottom: 0, zTop: 1000, finish: 'kitchen_tile' },
  { id: 'w-kit-ext-head', label: 'Kitchen Window Lintel', kind: 'structural', x1: 1900, y1: 5320, x2: 2050, y2: 6115, zBottom: 2350, zTop: H, finish: 'kitchen_tile' },
  { id: 'w-kit-ext-bot', label: 'Kitchen Ext Pier Lower (150mm)', kind: 'structural', x1: 1900, y1: 6115, x2: 2050, y2: 6150, zBottom: 0, zTop: H, finish: 'kitchen_tile' },

  // 6. STRUCTURAL WALL BETWEEN KITCHEN & BATHROOM (230mm thick)
  { id: 'w-kit-bath-struct', label: 'Kitchen/Bath Structural Wall (230mm)', kind: 'structural', x1: 1755, y1: 4000, x2: 1985, y2: 4775, zBottom: 0, zTop: H, finish: 'bath_tile' },

  // 7. BOTTOM EXTERIOR RE-ENTRANT WALL (250mm thick)
  { id: 'w-bot-duct-left', label: 'Bath South Wall & Pipe Duct', kind: 'structural', x1: 2050, y1: 4775, x2: 2955, y2: 5025, zBottom: 0, zTop: H, finish: 'bath_tile' },
  { id: 'w-bot-bath-sill', label: 'Bath Window Sill', kind: 'structural', x1: 2955, y1: 4775, x2: 3440, y2: 5025, zBottom: 0, zTop: 1050, finish: 'bath_tile' },
  { id: 'w-bot-bath-head', label: 'Bath Window Lintel', kind: 'structural', x1: 2955, y1: 4775, x2: 3440, y2: 5025, zBottom: 2350, zTop: H, finish: 'bath_tile' },
  { id: 'w-bot-mid-pier', label: 'Bottom Ext Pier (250mm)', kind: 'structural', x1: 3440, y1: 4775, x2: 4380, y2: 5025, zBottom: 0, zTop: H },
  { id: 'w-bot-liv-sill', label: 'BR1 Lightwell Window Sill', kind: 'structural', x1: 4380, y1: 4775, x2: 4850, y2: 5025, zBottom: 0, zTop: 950 },
  { id: 'w-bot-liv-head', label: 'BR1 Lightwell Window Lintel', kind: 'structural', x1: 4380, y1: 4775, x2: 4850, y2: 5025, zBottom: 2350, zTop: H },
  { id: 'w-bot-right-pier', label: 'Bottom Right Pier (250mm)', kind: 'structural', x1: 4850, y1: 4775, x2: 6615, y2: 5025, zBottom: 0, zTop: H },

  // 8. RIGHT EXTERIOR FACADE (200mm structural piers + 150mm window walls)
  { id: 'w-right-top-pier', label: 'Facade Top Pier (200mm)', kind: 'structural', x1: 6415, y1: 250, x2: 6615, y2: 450, zBottom: 0, zTop: H },
  { id: 'w-right-win1-sill', label: 'Facade Upper Sill (150mm)', kind: 'structural', x1: 6465, y1: 450, x2: 6615, y2: 2610, zBottom: 0, zTop: 900 },
  { id: 'w-right-win1-ac-spandrel', label: 'BR3 A/C Concrete Spandrel (150mm)', kind: 'structural', x1: 6465, y1: 450, x2: 6615, y2: 1150, zBottom: 1660, zTop: 1880 },
  { id: 'w-right-win1-head', label: 'Facade Upper Lintel (150mm)', kind: 'structural', x1: 6465, y1: 450, x2: 6615, y2: 2610, zBottom: 2350, zTop: H },
  { id: 'w-right-mid-pier', label: 'Facade Center Pier (200mm)', kind: 'structural', x1: 6415, y1: 2610, x2: 6615, y2: 2870, zBottom: 0, zTop: H },
  { id: 'w-right-win2-sill', label: 'Facade Lower Sill (150mm)', kind: 'structural', x1: 6465, y1: 2870, x2: 6615, y2: 3830, zBottom: 0, zTop: 900 },
  { id: 'w-right-win2-ac-wall', label: 'BR2 Solid Wall Below A/C Window (150mm)', kind: 'structural', x1: 6465, y1: 3830, x2: 6615, y2: 4575, zBottom: 0, zTop: 1880 },
  { id: 'w-right-win2-head', label: 'Facade Lower Lintel (150mm)', kind: 'structural', x1: 6465, y1: 2870, x2: 6615, y2: 4575, zBottom: 2350, zTop: H },
  { id: 'w-right-bot-pier', label: 'Facade Bottom Pier (200mm)', kind: 'structural', x1: 6415, y1: 4575, x2: 6615, y2: 4775, zBottom: 0, zTop: H },

  // 9. EXISTING 85mm KITCHEN & BATHROOM PARTITIONS (Non-alterable)
  { id: 'p-kit-top-l', label: 'Kitchen Partition Left (85mm · Non-alterable)', kind: 'non_alterable', x1: 225, y1: 4000, x2: 1035, y2: 4085, zBottom: 0, zTop: H },
  { id: 'p-kit-door-head', label: 'Kitchen Door Lintel (85mm · Non-alterable)', kind: 'non_alterable', x1: 1035, y1: 4000, x2: 1755, y2: 4085, zBottom: 2050, zTop: H },

  { id: 'p-bath-left-top', label: 'Bath Left Partition Nib (85mm · Non-alterable)', kind: 'non_alterable', x1: 1900, y1: 2775, x2: 1985, y2: 3010, zBottom: 0, zTop: H },
  { id: 'p-bath-door-head', label: 'Bath Door Lintel (85mm · Non-alterable)', kind: 'non_alterable', x1: 1900, y1: 3010, x2: 1985, y2: 3660, zBottom: 2050, zTop: H },
  { id: 'p-bath-left-bot', label: 'Bath Left Partition Lower (85mm · Non-alterable)', kind: 'non_alterable', x1: 1900, y1: 3660, x2: 1985, y2: 4000, zBottom: 0, zTop: H },
  { id: 'p-bath-top', label: 'Bath Top Partition (85mm · Non-alterable)', kind: 'non_alterable', x1: 1900, y1: 2690, x2: 3540, y2: 2775, zBottom: 0, zTop: H },
  { id: 'p-bath-right', label: 'Bath Right Partition (85mm · Non-alterable)', kind: 'non_alterable', x1: 3455, y1: 2775, x2: 3540, y2: 4775, zBottom: 0, zTop: H },

  // 10. NEW 75mm 3-BEDROOM PARTITIONS (L-Shape BR1/BR2 Beds + Elevated BR3 3-Section Door)
  // BR2 / BR1 West Partition Aligned Axis (X: 4750..4825, Y: 2165..3695)
  { id: 'p-br32-west-mid', label: 'BR3/BR2 West Corner Pier (75mm)', kind: 'partition', x1: 4750, y1: 2165, x2: 4825, y2: 2270, zBottom: 0, zTop: H },
  { id: 'p-br2-door-head', label: 'BR2 Door Lintel (75mm)', kind: 'partition', x1: 4750, y1: 2270, x2: 4825, y2: 2920, zBottom: 2050, zTop: H },
  { id: 'p-br12-step-v', label: 'BR1 / BR2 Aligned Step Vertical (75mm)', kind: 'partition', x1: 4750, y1: 2920, x2: 4825, y2: 3695, zBottom: 0, zTop: H },

  // Stepped Acoustic Divider between BR3 & BR2 (wraps behind west-facing BR2 wardrobe and seals into center pier)
  { id: 'p-br32-div-l', label: 'BR3 / BR2 Divider Left (75mm)', kind: 'partition', x1: 4825, y1: 2165, x2: 6110, y2: 2240, zBottom: 0, zTop: H },
  { id: 'p-br32-step-v', label: 'BR3 / BR2 Step Vertical (75mm)', kind: 'partition', x1: 6035, y1: 2240, x2: 6110, y2: 2855, zBottom: 0, zTop: H },
  { id: 'p-br32-div-r', label: 'BR3 / BR2 Divider Right into Pier (75mm)', kind: 'partition', x1: 6110, y1: 2780, x2: 6415, y2: 2855, zBottom: 0, zTop: H },

  // Stepped Acoustic Divider between BR2 & BR1 (wraps around BR1 106×190 bunk bed)
  { id: 'p-br1-north-l', label: 'BR1 North Stub (75mm)', kind: 'partition', x1: 3540, y1: 2950, x2: 4030, y2: 3025, zBottom: 0, zTop: H },
  { id: 'p-br1-door-head', label: 'BR1 Door Lintel (75mm)', kind: 'partition', x1: 4030, y1: 2950, x2: 4680, y2: 3025, zBottom: 2050, zTop: H },
  { id: 'p-br1-north-mid', label: 'BR1 / BR2 Step North (75mm)', kind: 'partition', x1: 4680, y1: 2950, x2: 4750, y2: 3025, zBottom: 0, zTop: H },
  { id: 'p-br12-step-h', label: 'BR1 / BR2 Step Horizontal (75mm)', kind: 'partition', x1: 4825, y1: 3620, x2: 5535, y2: 3695, zBottom: 0, zTop: H },
  { id: 'p-br12-div', label: 'BR1 / BR2 Thin Wooden Partition (35mm)', kind: 'partition', finish: 'wood', x1: 5500, y1: 3695, x2: 5535, y2: 4775, zBottom: 0, zTop: H },
];

export const EXTERIOR_FEATURES: ExteriorFeatureSpec[] = [
  { id: 'ext-fin-top', label: 'Structural Top Wall Extension', kind: 'fin', x1: 6615, y1: 0, x2: 7140, y2: 250, zBottom: 0, zTop: H },
  { id: 'ext-ac-top', label: 'Upper A/C Platform / Hood', kind: 'ac_hood', x1: 6615, y1: 250, x2: 7330, y2: 1150, zBottom: 1790, zTop: 1880 },
  { id: 'ext-ac-bot', label: 'Lower A/C Platform / Hood', kind: 'ac_hood', x1: 6615, y1: 3830, x2: 7140, y2: 4585, zBottom: 1790, zTop: 1880 },
  { id: 'ext-fin-bot', label: 'Architectural Feature Fin', kind: 'fin', x1: 6615, y1: 4775, x2: 7140, y2: 5025, zBottom: 0, zTop: H },
];

export const PIPE_DUCT = {
  x1: 2395,
  y1: 4775,
  x2: 2635,
  y2: 5000,
};

export const FIXTURES = {
  shower: {
    x1: 1985,
    y1: 3925,
    x2: 2835,
    y2: 4775,
    chamferMm: 330,
    curbHeightMm: 100,
    glassHeightMm: 2000,
  },
  toilet: {
    centerX: 3150,
    backY: 4760,
    widthMm: 420,
    depthMm: 680,
  },
  vanity: {
    rightX: 3455,
    centerY: 3460,
    depthMm: 430,
    widthMm: 580,
    heightMm: 820,
  },
  kitchenCounter: {
    x1: 750,
    y1: 5550,
    x2: 1900,
    y2: 6150,
    heightMm: 850,
    sinkCenterX: 1450,
    sinkCenterY: 5850,
  },
} as const;
