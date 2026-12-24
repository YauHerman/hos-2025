/**
 * Dimension-accurate site geometry for Wui Hei Court (匯熙苑) Block A & Block B,
 * extracted directly from HOS 2025 Sales Brochure Page 19 (1:500 CAD Layout Plan,
 * scale: 141.75 pt = 25.00 m), Pages 24/26, Pages 79-80 (Cross-Sections), and
 * Pages 81-86 (Elevations), anchored to Flat 15 (Block A, 4/F).
 *
 * Coordinate System (meters, flat15.ts plan space converted to m):
 *   Flat 15 spans X: 0.00..7.33 m, Y: 0.00..6.25 m, Z: 0.00..2.55 m (clear ceiling)
 *   Anchor: A14 (Block A inner NE/SW courtyard corner) = (X = 7.14 m, Y = 0.00 m)
 *   +X: outward ESE (120°) across courtyard toward Block B
 *   +Y: along Block A SW Wing SSW (210°) toward Flat 16..19 & Kam Yee Road
 *   +Z: vertical elevation relative to Flat 15 4/F FFL (0.00 m = +26.450 mPD)
 */

export type Pt2M = readonly [number, number];

export const SITE_ELEVATIONS_M = {
  /** Kam Yee Road street level (+8.77 mPD) */
  street: -17.7,
  /** Courtyard retail / social-welfare block flat roof (-8.20 m) */
  courtyardBlockTop: -8.2,
  /** 1/F podium & colonnade top under Block A & Block B */
  podiumColonnadeTop: -6.4,
  /** Transfer structure / louver ventilation band top = 2/F FFL (+20.950 mPD) */
  transferTop2F: -5.5,
  /** 4/F Flat 15 finished floor level (+26.450 mPD) */
  floor4F: 0.0,
  /** 5/F finished floor level (+29.200 mPD) */
  floor5F: 2.75,
  /** Typical residential floor-to-floor height (2/F - 15/F) */
  floorToFloor: 2.75,
  /** 16/F roof slab (+62.42 mPD, includes taller 2.97 m top floor) */
  roofSlab: 35.97,
  /** Roof parapet top */
  parapetTop: 37.32,
  /** Rooftop lift machine / stair / water tank rooms */
  roofPlantTop: 41.5,
} as const;

export interface RoofPlantBox {
  centerX: number;
  centerY: number;
  width: number;
  depth: number;
  height: number;
  rotRad: number;
}

/**
 * Block A — NE Wing + Central Core (strictly Y <= 0, zero overlap with Flat 15).
 * Courtyard facade runs from A14 (7.14, 0) out to A1 (55.13, -12.86) at ~15° north of east.
 */
export const BLOCK_A_NORTH_CORE_POLY: Pt2M[] = [
  [7.14, 0.0],
  [25.33, -4.88],
  [29.06, -5.87],
  [49.02, -11.22],
  [55.13, -12.86],
  [48.0, -31.75],
  [28.4, -26.5],
  [22.28, -24.87],
  [2.33, -19.52],
  [-12.96, -5.79],
  [-12.96, 0.0],
];

/**
 * Block A — NW Wing (Flats 23-30, strictly Y <= -5.79).
 */
export const BLOCK_A_NW_WING_POLY: Pt2M[] = [
  [-12.96, -5.79],
  [-16.61, -12.12],
  [-28.19, -32.19],
  [-27.65, -34.24],
  [-27.12, -34.54],
  [-12.84, -42.79],
  [2.33, -19.52],
];

/**
 * Block A — SW Wing split into clean sub-regions around Flat 15 & its 2.35 m south lightwell.
 * Outer SW Wing span: X = -12.96..7.14 m, Y = 0.00..23.62 m.
 */
/** SW Wing west of Flat 15 corridor wall (always present on 4/F, lower & upper) */
export const BLOCK_A_SW_WEST_STRIP_POLY: Pt2M[] = [
  [-12.96, 0.0],
  [-0.02, 0.0],
  [-0.02, 7.375],
  [-12.96, 7.375],
];

/** Flat 15 main structural bay (used on 2/F-3/F and 5/F-16/F ONLY; OPEN on 4/F) */
export const BLOCK_A_SW_FLAT15_BAY_POLY: Pt2M[] = [
  [-0.02, 0.0],
  [6.62, 0.0],
  [6.62, 5.025],
  [-0.02, 5.025],
];

/** Kitchen spine (X: -0.02..2.05, Y: 5.025..7.375) used on 2/F-3/F and 5/F-16/F */
export const BLOCK_A_SW_KITCHEN_SPINE_POLY: Pt2M[] = [
  [-0.02, 5.025],
  [2.05, 5.025],
  [2.05, 7.375],
  [-0.02, 7.375],
];

/** Flat 16's kitchen half on 4/F ONLY (keeps Flat 15 kitchen Y <= 6.25 open) */
export const BLOCK_A_SW_FLAT16_KIT_4F_POLY: Pt2M[] = [
  [-0.02, 6.255],
  [2.05, 6.255],
  [2.05, 7.375],
  [-0.02, 7.375],
];

/**
 * SW Wing South Block (Flats 16-19, Y >= 7.375).
 * Leaves the exact 2.35 m re-entrant lightwell (X: 2.05..7.14, Y: 5.025..7.375) open to the sky!
 */
export const BLOCK_A_SW_SOUTH_BLOCK_POLY: Pt2M[] = [
  [-12.96, 7.375],
  [7.14, 7.375],
  [7.14, 22.13],
  [5.64, 23.62],
  [-10.02, 23.62],
  [-12.96, 14.13],
];

/**
 * Block B — Complete 3-wing tower perimeter from Sales Brochure Page 19 CAD coordinates
 * (shifted -0.19 m in X so A14 aligns at X = 7.14 m).
 */
export const BLOCK_B_FULL_POLY: Pt2M[] = [
  [74.61, 31.33],
  [58.94, 54.45],
  [59.34, 56.53],
  [64.61, 60.11],
  [73.33, 66.02],
  [75.41, 65.62],
  [76.8, 63.57],
  [92.48, 40.45],
  [97.23, 33.45],
  [100.75, 28.25],
  [102.66, 21.01],
  [104.8, 12.87],
  [120.4, 8.69],
  [129.62, 6.22],
  [130.68, 4.39],
  [124.31, -12.96],
  [106.19, -8.11],
  [103.14, -7.29],
  [93.92, -4.82],
  [93.63, -5.88],
  [92.89, -8.63],
  [91.15, -15.14],
  [90.61, -17.15],
  [90.15, -18.86],
  [87.0, -24.23],
  [81.63, -24.95],
  [77.5, -23.84],
  [78.04, -21.83],
  [70.82, -19.89],
  [69.76, -18.06],
  [70.04, -17.01],
  [73.81, -2.95],
  [76.68, 7.75],
  [74.77, 14.99],
  [73.14, 21.16],
];

/** Courtyard-facing vertical architectural fin segments on Block B (west & NW faces) */
export const BLOCK_B_FIN_SEGMENTS: Array<readonly [Pt2M, Pt2M]> = [
  [[74.61, 31.33], [58.94, 54.45]], // South wing west face
  [[76.68, 7.75], [73.14, 21.16]],  // Core west face
  [[76.68, 7.75], [70.04, -17.01]], // NW wing SW face
];

/** Courtyard-facing vertical architectural fin segment on Block A NE Wing */
export const BLOCK_A_NE_FIN_SEGMENTS: Array<readonly [Pt2M, Pt2M]> = [
  [[7.14, 0.0], [55.13, -12.86]],
];

/** Courtyard retail / commercial / social-welfare block (36.0 m × 20.1 m) */
export const COURTYARD_RETAIL_POLY: Pt2M[] = [
  [5.14, 31.68],
  [37.21, 48.04],
  [46.34, 30.15],
  [14.28, 13.79],
];

/** Wui Hei Court site lot boundary (approx. landscaped courtyard apron) */
export const SITE_LOT_POLY: Pt2M[] = [
  [-45.11, 6.47],
  [97.84, 79.42],
  [149.58, 3.26],
  [81.61, -28.46],
  [-16.41, -49.77],
];

/** Kam Yee Road (south boundary street) */
export const KAM_YEE_ROAD_POLY: Pt2M[] = [
  [-50.42, 9.1],
  [101.96, 86.87],
  [103.96, 82.94],
  [-48.41, 5.18],
];

/** Ho Pui Channel (northern drainage canal) */
export const HO_PUI_CHANNEL_POLY: Pt2M[] = [
  [-15.61, -51.34],
  [150.78, 0.9],
  [153.99, -5.38],
  [-12.4, -57.63],
];

/** Rooftop lift machine rooms, water tanks & stair hoods on Block A NE/NW wings & core */
export const BLOCK_A_NORTH_ROOF_PLANTS: RoofPlantBox[] = [
  { centerX: 28.0, centerY: -15.5, width: 12.0, depth: 8.5, height: 4.8, rotRad: Math.atan2(-12.86, 47.99) },
  { centerX: 43.0, centerY: -19.5, width: 9.0, depth: 7.5, height: 3.8, rotRad: Math.atan2(-12.86, 47.99) },
  { centerX: -2.0, centerY: -9.5, width: 10.5, depth: 9.0, height: 5.5, rotRad: 0 },
  { centerX: -14.5, centerY: -27.5, width: 10.0, depth: 8.0, height: 4.6, rotRad: Math.atan2(-32.19 - -5.79, -28.19 - -12.96) },
];

/** Rooftop stair/lift hood on Block A SW Wing (shown only when upperSwGroup is visible) */
export const BLOCK_A_SW_ROOF_PLANTS: RoofPlantBox[] = [
  { centerX: -3.5, centerY: 13.5, width: 9.0, depth: 7.5, height: 4.8, rotRad: 0 },
];

/** Rooftop lift machine rooms, water tanks & stair hoods on Block B */
export const BLOCK_B_ROOF_PLANTS: RoofPlantBox[] = [
  { centerX: 89.5, centerY: 10.5, width: 12.5, depth: 10.0, height: 5.5, rotRad: Math.atan2(21.01 - 12.87, 102.66 - 104.8) },
  { centerX: 77.5, centerY: 42.5, width: 10.0, depth: 8.5, height: 4.8, rotRad: Math.atan2(54.45 - 31.33, 58.94 - 74.61) },
  { centerX: 107.0, centerY: 0.5, width: 10.5, depth: 8.0, height: 4.5, rotRad: Math.atan2(-12.96 - 4.39, 124.31 - 130.68) },
  { centerX: 80.0, centerY: -10.5, width: 9.0, depth: 7.5, height: 4.2, rotRad: Math.atan2(-18.06 - 7.75, 69.76 - 76.68) },
];

/** Landscaped courtyard lawn planters between Block A, Courtyard Retail, and Block B */
export const COURTYARD_PLANTERS: Pt2M[][] = [
  [
    [16.0, -1.5],
    [39.0, -7.8],
    [41.5, 1.5],
    [18.5, 7.8],
  ],
  [
    [45.5, 4.0],
    [66.0, -1.5],
    [69.0, 14.0],
    [48.5, 20.5],
  ],
  [
    [47.0, 26.0],
    [68.0, 21.0],
    [64.5, 36.0],
    [44.0, 41.5],
  ],
];

/** Stylized courtyard trees (xM, yM, heightM, crownRadiusM) scattered in open plaza */
export const COURTYARD_TREES: Array<readonly [number, number, number, number]> = [
  [18.5, 2.0, 6.2, 2.6],
  [26.0, 0.2, 5.4, 2.3],
  [33.5, -1.8, 6.8, 2.8],
  [40.0, -2.5, 5.6, 2.4],
  [49.5, 5.5, 6.5, 2.7],
  [57.0, 3.0, 5.8, 2.4],
  [62.0, 9.5, 6.4, 2.6],
  [52.5, 13.0, 5.2, 2.2],
  [58.5, 16.5, 6.0, 2.5],
  [49.0, 29.0, 5.5, 2.3],
  [57.5, 26.5, 6.6, 2.7],
  [53.0, 34.5, 5.8, 2.4],
  [45.5, 37.5, 6.2, 2.5],
  [12.0, 11.5, 5.2, 2.1],
  [23.0, 9.5, 5.9, 2.4],
  [34.5, 10.5, 6.4, 2.6],
  [42.0, 15.5, 5.6, 2.3],
  [16.0, 42.0, 6.0, 2.5],
  [28.0, 48.0, 5.4, 2.2],
  [39.0, 54.0, 6.5, 2.6],
  [51.0, 58.0, 5.8, 2.4],
  [85.0, 65.0, 6.8, 2.8],
  [105.0, 45.0, 6.0, 2.5],
  [122.0, 24.0, 6.2, 2.6],
];
