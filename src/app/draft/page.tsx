"use client";

import { useState } from "react";
import { generateDraft, DraftResult } from "@/lib/milty";
import { factionColor } from "@/lib/factions";
import { getTile } from "@/lib/tiles";
import { PageTitle, Section } from "@/components/ui";

export default function DraftPage() {
  const [playerCount, setPlayerCount] = useState(6);
  const [usePok, setUsePok] = useState(true);
  const [result, setResult] = useState<DraftResult | null>(null);

  function roll() {
    setResult(generateDraft(playerCount, { usePok }));
  }

  return (
    <div>
      <PageTitle
        title="Milty Draft"
        subtitle="Generate balanced starting slices, factions & seating"
      />

      <Section title="Setup">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label">Players</label>
            <select
              className="input w-28"
              value={playerCount}
              onChange={(e) => setPlayerCount(Number(e.target.value))}
            >
              {[3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={usePok}
              onChange={(e) => setUsePok(e.target.checked)}
            />
            Include Prophecy of Kings tiles
          </label>
          <button className="btn-gold" onClick={roll}>
            🎲 Generate Draft
          </button>
        </div>
        <p className="mt-3 text-xs text-nebula-soft/50">
          Slices are balanced into even resource/influence neighbourhoods using a
          3-tier snake distribution. Hit generate again to reshuffle.
        </p>
      </Section>

      {result && (
        <>
          <Section title="Slices">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.slices.map((slice) => (
                <div
                  key={slice.index}
                  className="rounded-lg border border-nebula-deep/40 bg-abyss/40 p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="heading text-lg text-gold">
                      Slice {slice.index}
                    </span>
                    <span className="text-xs text-nebula-soft/60">
                      <span className="text-cosmic">{slice.resources}</span>
                      <span className="mx-1">/</span>
                      <span className="text-nebula-soft">{slice.influence}</span>
                    </span>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {slice.tiles.map((t, i) => (
                      <li key={i} className="flex justify-between">
                        <span className="text-nebula-soft/80">
                          <span className="text-white/90">{t.id}</span> · {t.name}
                        </span>
                        <span className="text-xs text-nebula-soft/50">
                          {t.r}/{t.i}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-nebula-soft/50">
              Numbers show total resources / influence per slice.
            </p>
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Faction Pool">
              <div className="flex flex-wrap gap-2">
                {result.factions.map((f) => (
                  <span
                    key={f}
                    className="chip text-sm"
                    style={{ borderColor: factionColor(f), color: factionColor(f) }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            </Section>

            <Section title="Suggested Speaker Order">
              <ol className="space-y-1 text-sm">
                {result.seatOrder.map((seat, i) => (
                  <li key={i}>
                    <span className="text-gold">#{i + 1}</span> → Slice {seat}
                  </li>
                ))}
              </ol>
            </Section>
          </div>
        </>
      )}
    </div>
  );
}
