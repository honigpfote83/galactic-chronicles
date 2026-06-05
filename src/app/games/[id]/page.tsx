"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { fetchFullGame, fetchPlayers } from "@/lib/data";
import { FullGame, Player } from "@/lib/types";
import { standings, vpProgression, winnerId } from "@/lib/stats";
import { factionColor, factionShort } from "@/lib/factions";
import { PageTitle, Section, Loading, Empty, StatCard } from "@/components/ui";
import HexMap, { ringsForPlayers, HomeAssignment } from "@/components/HexMap";
import VpProgressionChart from "@/components/charts/VpProgressionChart";

export default function GameViewPage() {
  const params = useParams();
  const id = params.id as string;

  const [fg, setFg] = useState<FullGame | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [g, p] = await Promise.all([fetchFullGame(id), fetchPlayers(true)]);
        setFg(g);
        setPlayers(p);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const nameById = useMemo(
    () => new Map(players.map((p) => [p.id, p.name])),
    [players]
  );

  const standingRows = useMemo(() => (fg ? standings(fg) : []), [fg]);
  const wId = useMemo(() => (fg ? winnerId(fg) : null), [fg]);

  const homes: HomeAssignment[] = useMemo(() => {
    if (!fg) return [];
    return [...fg.players]
      .sort((a, b) => a.seat_position - b.seat_position)
      .map((gp) => ({
        label: `${nameById.get(gp.player_id) ?? "?"} · ${factionShort(gp.faction)}`,
        color: factionColor(gp.faction),
      }));
  }, [fg, nameById]);

  const progression = useMemo(
    () => (fg ? vpProgression(fg, players) : null),
    [fg, players]
  );

  const maxRound = useMemo(() => {
    if (!fg) return 0;
    return Math.max(
      0,
      ...fg.events.map((e) => e.round_number),
      ...fg.objectives.map((o) => o.round_number)
    );
  }, [fg]);

  if (loading) return <Loading />;
  if (!fg) return <Empty>Game not found.</Empty>;

  const rings = ringsForPlayers(fg.players.length);

  return (
    <div>
      <PageTitle
        title={`Game · ${fg.game.date_played}`}
        subtitle={`${fg.players.length} players · VP target ${fg.game.vp_target}`}
        right={
          <Link href="/games" className="btn-ghost">
            ← Archive
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Winner"
          value={wId ? nameById.get(wId) ?? "?" : "—"}
        />
        <StatCard
          label="Duration"
          value={fg.game.duration_hours ? `${fg.game.duration_hours}h` : "—"}
        />
        <StatCard label="Rounds" value={maxRound || "—"} />
        <StatCard
          label="Expansions"
          value={
            [
              fg.game.uses_pok ? "PoK" : null,
              fg.game.uses_codex ? "Codex" : null,
            ]
              .filter(Boolean)
              .join(" + ") || "Base"
          }
        />
      </div>

      <Section title="Final Standings">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-nebula-soft/60">
              <th className="py-2">Pos</th>
              <th className="py-2">Player</th>
              <th className="py-2">Faction</th>
              <th className="py-2 text-right">Seat</th>
              <th className="py-2 text-right">VP</th>
            </tr>
          </thead>
          <tbody>
            {standingRows.map((row) => {
              const gp = fg.players.find((g) => g.player_id === row.playerId);
              return (
                <tr
                  key={row.playerId}
                  className="border-t border-nebula-deep/20"
                >
                  <td className="py-2">
                    {row.position === 1 ? "👑" : row.position}
                  </td>
                  <td className="py-2">
                    <Link
                      href={`/players/${row.playerId}`}
                      className="font-semibold text-gold hover:underline"
                    >
                      {nameById.get(row.playerId) ?? "?"}
                    </Link>
                  </td>
                  <td className="py-2">
                    <span
                      className="mr-2 inline-block h-2 w-2 rounded-full"
                      style={{ background: factionColor(row.faction) }}
                    />
                    {factionShort(row.faction)}
                  </td>
                  <td className="py-2 text-right">{gp?.seat_position}</td>
                  <td className="py-2 text-right font-semibold">{row.vp}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>

      {progression && progression.names.length > 0 && (
        <Section title="VP Progression">
          <VpProgressionChart
            data={progression.data}
            series={progression.names.map((n) => {
              const gp = fg.players.find((g) => g.player_id === n.id);
              return { name: n.name, color: factionColor(gp?.faction) };
            })}
          />
        </Section>
      )}

      <Section title="Galaxy Map">
        <HexMap rings={rings} value={fg.game.map_data} homes={homes} />
        <p className="mt-2 text-center text-xs text-nebula-soft/50">
          Hover a hex to see the system name (where known).
        </p>
      </Section>

      <Section title="Round-by-Round Timeline">
        {maxRound === 0 ? (
          <p className="text-nebula-soft/60">No scoring recorded.</p>
        ) : (
          <div className="space-y-4">
            {Array.from({ length: maxRound }, (_, i) => i + 1).map((round) => {
              const objs = fg.objectives.filter((o) => o.round_number === round);
              const events = fg.events.filter((e) => e.round_number === round);
              if (objs.length === 0 && events.length === 0) return null;
              return (
                <div
                  key={round}
                  className="rounded-lg border border-nebula-deep/30 bg-abyss/40 p-4"
                >
                  <div className="heading mb-2 text-gold">Round {round}</div>
                  {objs.length > 0 && (
                    <div className="mb-2 text-sm">
                      <span className="text-nebula-soft/60">
                        Public objectives:{" "}
                      </span>
                      {objs.map((o) => (
                        <span key={o.id} className="chip mr-1">
                          {o.name} {o.stage === 2 ? "(II)" : "(I)"}
                        </span>
                      ))}
                    </div>
                  )}
                  <ul className="space-y-1 text-sm">
                    {events.map((e) => (
                      <li key={e.id} className="text-nebula-soft/80">
                        <span className="text-gold">
                          {nameById.get(e.player_id) ?? "?"}
                        </span>{" "}
                        +{e.points}{" "}
                        <span className="text-nebula-soft/50">
                          ({e.event_type}
                          {e.note ? ` · ${e.note}` : ""})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {fg.game.session_notes && (
        <Section title="Session Notes">
          <p className="whitespace-pre-wrap text-sm text-nebula-soft/80">
            {fg.game.session_notes}
          </p>
        </Section>
      )}
    </div>
  );
}
