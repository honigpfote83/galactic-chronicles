// A reference of TI4 *system tiles* (the planet/anomaly tiles you place on the
// board). Used for (a) autocomplete hints on the galaxy-map step and (b) the
// Milty draft balancer. Values are community-sourced and editable — the map
// inputs accept ANY free text, so this list only needs to be "good enough".
//
//  type:  "blue"  = planet system (draftable),  "red" = anomaly/empty,
//         "home"  = faction home,  "special" = Mecatol / wormhole nexus / hyperlane
//  r / i: total resources / influence on the tile

export type TileType = "blue" | "red" | "home" | "special";

export interface SystemTile {
  id: string;
  name: string;
  type: TileType;
  r: number; // resources
  i: number; // influence
  planets: number;
  wormhole?: "alpha" | "beta" | "gamma" | "delta";
  anomaly?: "nebula" | "supernova" | "asteroid" | "rift";
  legendary?: boolean;
}

// --- Blue-backed planet systems (the main Milty-draftable pool) ---------------
const BLUE: SystemTile[] = [
  { id: "19", name: "Wellon", type: "blue", r: 1, i: 2, planets: 1 },
  { id: "20", name: "Vefut II", type: "blue", r: 2, i: 2, planets: 1 },
  { id: "21", name: "Thibah", type: "blue", r: 1, i: 1, planets: 1 },
  { id: "22", name: "Tar'Mann", type: "blue", r: 1, i: 1, planets: 1 },
  { id: "23", name: "Saudor", type: "blue", r: 2, i: 2, planets: 1 },
  { id: "24", name: "Mehar Xull", type: "blue", r: 1, i: 3, planets: 1 },
  { id: "25", name: "Quann", type: "blue", r: 2, i: 1, planets: 1, wormhole: "beta" },
  { id: "26", name: "Lodor", type: "blue", r: 3, i: 1, planets: 1, wormhole: "alpha" },
  { id: "27", name: "New Albion / Starpoint", type: "blue", r: 4, i: 2, planets: 2 },
  { id: "28", name: "Tequ'ran / Torkan", type: "blue", r: 2, i: 3, planets: 2 },
  { id: "29", name: "Qucen'n / Rarron", type: "blue", r: 1, i: 5, planets: 2 },
  { id: "30", name: "Mellon / Zohbat", type: "blue", r: 4, i: 3, planets: 2 },
  { id: "31", name: "Lazar / Sakulag", type: "blue", r: 3, i: 2, planets: 2 },
  { id: "32", name: "Dal Bootha / Xxehan", type: "blue", r: 1, i: 3, planets: 2 },
  { id: "33", name: "Corneeq / Resculon", type: "blue", r: 3, i: 2, planets: 2 },
  { id: "34", name: "Centauri / Gral", type: "blue", r: 2, i: 3, planets: 2 },
  { id: "35", name: "Bereg / Lirta IV", type: "blue", r: 5, i: 4, planets: 2 },
  { id: "36", name: "Arnor / Lor", type: "blue", r: 3, i: 3, planets: 2 },
  { id: "37", name: "Arinam / Meer", type: "blue", r: 2, i: 4, planets: 2 },
  { id: "38", name: "Abyz / Fria", type: "blue", r: 5, i: 0, planets: 2 },
  // Prophecy of Kings blue systems
  { id: "59", name: "Archon Vail", type: "blue", r: 1, i: 3, planets: 1 },
  { id: "60", name: "Perimeter", type: "blue", r: 2, i: 1, planets: 1 },
  { id: "61", name: "Ang", type: "blue", r: 2, i: 0, planets: 1 },
  { id: "62", name: "Sem-Lore", type: "blue", r: 3, i: 2, planets: 1 },
  { id: "63", name: "Vorhal", type: "blue", r: 0, i: 2, planets: 1 },
  { id: "64", name: "Atlas", type: "blue", r: 3, i: 1, planets: 1, wormhole: "gamma" },
  { id: "65", name: "Primor", type: "blue", r: 2, i: 1, planets: 1, legendary: true },
  { id: "66", name: "Hope's End", type: "blue", r: 3, i: 0, planets: 1, legendary: true },
  { id: "69", name: "Ash / Tren'lak", type: "blue", r: 2, i: 2, planets: 2 },
  { id: "70", name: "Jeol Ir / Akan", type: "blue", r: 3, i: 4, planets: 2 },
  { id: "71", name: "Mirage", type: "blue", r: 1, i: 2, planets: 1, legendary: true },
  { id: "72", name: "Velnor / Ethan", type: "blue", r: 3, i: 3, planets: 2 },
  { id: "73", name: "Cealdri / Xanhei", type: "blue", r: 2, i: 4, planets: 2 },
  { id: "74", name: "Kraag / Siig", type: "blue", r: 3, i: 1, planets: 2 },
  { id: "75", name: "Ba'kal / Alio Prima", type: "blue", r: 4, i: 2, planets: 2 },
  { id: "76", name: "Lisis / Velnor", type: "blue", r: 2, i: 2, planets: 2 },
  { id: "77", name: "Naazir / Rokha", type: "blue", r: 3, i: 3, planets: 2 },
  { id: "78", name: "Ixth / Arcturus", type: "blue", r: 4, i: 4, planets: 2 },
];

// --- Red-backed anomaly / empty systems ---------------------------------------
const RED: SystemTile[] = [
  { id: "39", name: "Wormhole (Alpha)", type: "red", r: 0, i: 0, planets: 0, wormhole: "alpha" },
  { id: "40", name: "Wormhole (Beta)", type: "red", r: 0, i: 0, planets: 0, wormhole: "beta" },
  { id: "41", name: "Gravity Rift", type: "red", r: 0, i: 0, planets: 0, anomaly: "rift" },
  { id: "42", name: "Nebula", type: "red", r: 0, i: 0, planets: 0, anomaly: "nebula" },
  { id: "43", name: "Supernova", type: "red", r: 0, i: 0, planets: 0, anomaly: "supernova" },
  { id: "44", name: "Asteroid Field", type: "red", r: 0, i: 0, planets: 0, anomaly: "asteroid" },
  { id: "45", name: "Asteroid Field", type: "red", r: 0, i: 0, planets: 0, anomaly: "asteroid" },
  { id: "46", name: "Empty Space", type: "red", r: 0, i: 0, planets: 0 },
  { id: "47", name: "Empty Space", type: "red", r: 0, i: 0, planets: 0 },
  { id: "48", name: "Empty Space", type: "red", r: 0, i: 0, planets: 0 },
  { id: "49", name: "Empty Space", type: "red", r: 0, i: 0, planets: 0 },
  { id: "50", name: "Empty Space", type: "red", r: 0, i: 0, planets: 0 },
  { id: "67", name: "Cormund", type: "red", r: 0, i: 0, planets: 0, anomaly: "rift" },
  { id: "68", name: "Hex: Empty", type: "red", r: 0, i: 0, planets: 0 },
  { id: "79", name: "Nebula (PoK)", type: "red", r: 0, i: 0, planets: 0, anomaly: "nebula" },
  { id: "80", name: "Supernova (PoK)", type: "red", r: 0, i: 0, planets: 0, anomaly: "supernova" },
];

const SPECIAL: SystemTile[] = [
  { id: "18", name: "Mecatol Rex", type: "special", r: 1, i: 6, planets: 1 },
  { id: "82", name: "Wormhole Nexus", type: "special", r: 0, i: 0, planets: 1, wormhole: "delta" },
];

export const SYSTEM_TILES: SystemTile[] = [...BLUE, ...RED, ...SPECIAL];

export const BLUE_TILES = BLUE;
export const RED_TILES = RED;

const tileById = new Map(SYSTEM_TILES.map((t) => [t.id, t]));
export function getTile(id: string): SystemTile | undefined {
  return tileById.get(id.trim());
}

// "Optimal value" weights influence and resources, with a small bonus per planet
// (more planets = more flexibility). Used by the Milty balancer.
export function tileValue(t: SystemTile): number {
  return t.r + t.i + t.planets * 0.5;
}
