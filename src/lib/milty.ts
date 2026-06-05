// Milty-style draft generator. Produces balanced "slices" of system tiles using a
// 3-tier snake distribution so every player's starting neighbourhood is roughly
// even in resources + influence. Pure client-side logic — no database needed.

import { BLUE_TILES, RED_TILES, SystemTile, tileValue } from "./tiles";
import { FACTIONS } from "./factions";

export interface Slice {
  index: number;
  tiles: SystemTile[];
  resources: number;
  influence: number;
  optimal: number; // combined "optimal value" score
}

export interface DraftResult {
  slices: Slice[];
  factions: string[]; // faction pool offered this draft
  seatOrder: number[]; // 1..N suggested speaker order
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const BLUE_PER_SLICE = 4;
const RED_PER_SLICE = 1;

/**
 * Balanced slice generation.
 *  - Splits the blue pool into 3 tiers (high / mid / low value).
 *  - Snake-drafts one tile from each tier-band across all slices so totals even out.
 *  - Adds one red (anomaly/empty) tile per slice for map texture.
 */
export function generateSlices(
  playerCount: number,
  opts: { usePok?: boolean } = {}
): Slice[] {
  const usePok = opts.usePok ?? true;

  // Filter the pool by expansion availability (PoK ids are >= 59).
  const bluePool = BLUE_TILES.filter((t) => usePok || Number(t.id) < 59);
  const redPool = RED_TILES.filter((t) => usePok || Number(t.id) < 59);

  const needBlue = playerCount * BLUE_PER_SLICE;
  if (bluePool.length < needBlue) {
    // Not enough distinct tiles — fall back to fewer blue per slice.
    return greedyFallback(playerCount, bluePool, redPool);
  }

  // Sort by value, then take the strongest `needBlue` tiles and balance them.
  const sorted = shuffle(bluePool).sort((a, b) => tileValue(b) - tileValue(a));
  const chosen = sorted.slice(0, needBlue);

  const slices: SystemTile[][] = Array.from({ length: playerCount }, () => []);

  // Snake distribution: pass left-to-right, then right-to-left, repeatedly.
  chosen
    .sort((a, b) => tileValue(b) - tileValue(a))
    .forEach((tile, idx) => {
      const round = Math.floor(idx / playerCount);
      const pos = idx % playerCount;
      const slot = round % 2 === 0 ? pos : playerCount - 1 - pos;
      slices[slot].push(tile);
    });

  // One red tile per slice.
  const reds = shuffle(redPool);
  slices.forEach((s, i) => {
    for (let k = 0; k < RED_PER_SLICE; k++) {
      const red = reds[(i * RED_PER_SLICE + k) % reds.length];
      if (red) s.push(red);
    }
  });

  return finalize(slices);
}

function greedyFallback(
  playerCount: number,
  bluePool: SystemTile[],
  redPool: SystemTile[]
): Slice[] {
  const slices: SystemTile[][] = Array.from({ length: playerCount }, () => []);
  shuffle(bluePool)
    .sort((a, b) => tileValue(b) - tileValue(a))
    .forEach((tile) => {
      // Always drop the next tile on the currently-weakest slice.
      let min = 0;
      slices.forEach((s, i) => {
        const v = s.reduce((acc, t) => acc + tileValue(t), 0);
        const mv = slices[min].reduce((acc, t) => acc + tileValue(t), 0);
        if (v < mv) min = i;
      });
      slices[min].push(tile);
    });
  const reds = shuffle(redPool);
  slices.forEach((s, i) => {
    if (reds[i]) s.push(reds[i]);
  });
  return finalize(slices);
}

function finalize(raw: SystemTile[][]): Slice[] {
  return raw.map((tiles, index) => {
    const resources = tiles.reduce((a, t) => a + t.r, 0);
    const influence = tiles.reduce((a, t) => a + t.i, 0);
    const optimal = tiles.reduce((a, t) => a + tileValue(t), 0);
    return { index: index + 1, tiles, resources, influence, optimal };
  });
}

export function draftFactions(count: number, usePok = true): string[] {
  const pool = FACTIONS.filter(
    (f) => usePok || f.expansion === "Base"
  ).map((f) => f.name);
  return shuffle(pool).slice(0, count);
}

export function generateDraft(
  playerCount: number,
  opts: { usePok?: boolean } = {}
): DraftResult {
  const slices = generateSlices(playerCount, opts);
  const factions = draftFactions(playerCount, opts.usePok ?? true);
  const seatOrder = shuffle(
    Array.from({ length: playerCount }, (_, i) => i + 1)
  );
  return { slices, factions, seatOrder };
}
