"use client";

import { useMemo } from "react";
import { getTile } from "@/lib/tiles";

// ---------------------------------------------------------------------------
//  Hand-coded SVG hex galaxy map.
//  - Pointy-top hexes laid out in concentric rings (center = Mecatol Rex).
//  - rings scale with player count (handled by the parent).
//  - Editable mode: each hex shows a text input for its tile code.
//  - Read-only mode: renders the saved tile codes + home labels.
//  Map data is a { "q,r": "tileCode" } object keyed by axial coordinates.
// ---------------------------------------------------------------------------

const SIZE = 46; // center-to-corner radius in px

interface Cube {
  x: number;
  y: number;
  z: number;
}

const DIRECTIONS: Cube[] = [
  { x: 1, y: -1, z: 0 },
  { x: 1, y: 0, z: -1 },
  { x: 0, y: 1, z: -1 },
  { x: -1, y: 1, z: 0 },
  { x: -1, y: 0, z: 1 },
  { x: 0, y: -1, z: 1 },
];

function add(a: Cube, b: Cube): Cube {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
function scale(a: Cube, k: number): Cube {
  return { x: a.x * k, y: a.y * k, z: a.z * k };
}

/** All hexes within `rings` of the center, as axial {q,r} pairs. */
function buildHexes(rings: number): { q: number; r: number; key: string }[] {
  const center: Cube = { x: 0, y: 0, z: 0 };
  const out: Cube[] = [center];
  for (let radius = 1; radius <= rings; radius++) {
    let cube = add(center, scale(DIRECTIONS[4], radius));
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < radius; j++) {
        out.push(cube);
        cube = add(cube, DIRECTIONS[i]);
      }
    }
  }
  return out.map((c) => ({ q: c.x, r: c.z, key: `${c.x},${c.z}` }));
}

function hexToPixel(q: number, r: number) {
  const x = SIZE * Math.sqrt(3) * (q + r / 2);
  const y = SIZE * (3 / 2) * r;
  return { x, y };
}

function hexCorners(cx: number, cy: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${cx + SIZE * Math.cos(angle)},${cy + SIZE * Math.sin(angle)}`);
  }
  return pts.join(" ");
}

export interface HomeAssignment {
  label: string; // e.g. "Alain · Hacan"
  color: string;
}

export interface HexMapProps {
  rings: number;
  value: Record<string, string>;
  editable?: boolean;
  onChange?: (key: string, tileCode: string) => void;
  /** In seat order; placed on evenly-spaced outer-ring hexes. */
  homes?: HomeAssignment[];
}

export default function HexMap({
  rings,
  value,
  editable = false,
  onChange,
  homes = [],
}: HexMapProps) {
  const hexes = useMemo(() => buildHexes(rings), [rings]);

  // Evenly distribute home labels across the outer ring (by seat order).
  const homeByKey = useMemo(() => {
    const map = new Map<string, HomeAssignment>();
    if (!homes.length) return map;
    const outer = hexes.filter(
      (h) => Math.max(Math.abs(h.q), Math.abs(h.r), Math.abs(-h.q - h.r)) === rings
    );
    // Outer hexes are already in ring order from buildHexes.
    const n = homes.length;
    homes.forEach((home, i) => {
      const idx = Math.round((i * outer.length) / n) % outer.length;
      map.set(outer[idx].key, home);
    });
    return map;
  }, [hexes, homes, rings]);

  const positions = hexes.map((h) => ({ ...h, ...hexToPixel(h.q, h.r) }));
  const xs = positions.map((p) => p.x);
  const ys = positions.map((p) => p.y);
  const pad = SIZE + 8;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const width = Math.max(...xs) - Math.min(...xs) + pad * 2;
  const height = Math.max(...ys) - Math.min(...ys) + pad * 2;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="mx-auto block h-auto w-full max-w-3xl"
        style={{ minWidth: rings >= 3 ? 520 : 360 }}
      >
        {positions.map((p) => {
          const isCenter = p.q === 0 && p.r === 0;
          const home = homeByKey.get(p.key);
          const code = isCenter ? "18" : value[p.key] ?? "";
          const tile = getTile(code);
          const fill = isCenter
            ? "rgba(232,185,35,0.18)"
            : home
            ? "rgba(138,79,255,0.18)"
            : code
            ? "rgba(22,28,64,0.85)"
            : "rgba(10,14,33,0.6)";
          const stroke = isCenter
            ? "#e8b923"
            : home
            ? home.color
            : "rgba(138,79,255,0.4)";

          return (
            <g key={p.key}>
              <polygon
                points={hexCorners(p.x, p.y)}
                fill={fill}
                stroke={stroke}
                strokeWidth={home || isCenter ? 2.5 : 1.2}
              />

              {isCenter ? (
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  className="heading"
                  fontSize="11"
                  fill="#f2d479"
                >
                  Mecatol
                </text>
              ) : editable ? (
                <foreignObject
                  x={p.x - SIZE * 0.62}
                  y={p.y - 14}
                  width={SIZE * 1.24}
                  height={28}
                >
                  <input
                    value={code}
                    onChange={(e) => onChange?.(p.key, e.target.value)}
                    placeholder="tile"
                    className="h-7 w-full rounded border border-nebula-deep/50 bg-abyss/80 text-center text-xs text-white placeholder:text-white/25 focus:border-gold focus:outline-none"
                  />
                </foreignObject>
              ) : (
                <text
                  x={p.x}
                  y={p.y + (home ? -2 : 4)}
                  textAnchor="middle"
                  className="heading"
                  fontSize="13"
                  fill={code ? "#e6e9f5" : "rgba(159,166,201,0.3)"}
                >
                  {code || "·"}
                </text>
              )}

              {/* Home label / tile name badge */}
              {!editable && home && (
                <text
                  x={p.x}
                  y={p.y + 12}
                  textAnchor="middle"
                  fontSize="8"
                  fill={home.color}
                >
                  {home.label}
                </text>
              )}
              {!editable && !home && tile && !isCenter && (
                <title>{`${tile.id} · ${tile.name}`}</title>
              )}
              {editable && home && (
                <text
                  x={p.x}
                  y={p.y + 20}
                  textAnchor="middle"
                  fontSize="8"
                  fill={home.color}
                >
                  {home.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Suggested ring count for a player count (matches TI4 board sizes). */
export function ringsForPlayers(playerCount: number): number {
  if (playerCount <= 4) return 2;
  return 3;
}
