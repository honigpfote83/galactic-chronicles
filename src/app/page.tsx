"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchFullGames, fetchPlayers } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { FullGame, Player } from "@/lib/types";
import {
  factionStats,
  leaderboard,
  overviewTotals,
} from "@/lib/stats";
import { factionColor, factionShort } from "@/lib/factions";
import { PageTitle, StatCard, Section, Loading, Empty } from "@/components/ui";
import SimpleBarChart from "@/components/charts/SimpleBarChart";

export default function HomePage() {
  const [games, setGames] = useState<FullGame[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [g, p] = await Promise.all([
          fetchFullGames(),
          fetchPlayers(true),
        ]);
        setGames(g);
        setPlayers(p);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totals = useMemo(() => overviewTotals(games), [games]);
  const board = useMemo(() => leaderboard(games, players), [games, players]);
  const factions = useMemo(() => factionStats(games), [games]);

  const mostPlayed = useMemo(
    () =>
      [...factions]
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 8)
        .map((f) => ({
          label: factionShort(f.faction),
          value: f.plays,
          color: factionColor(f.faction),
        })),
    [factions]
  );

  const bestWinRates = useMemo(
    () =>
      [...factions]
        .filter((f) => f.plays >= 1)
        .sort((a, b) => b.winRate - a.winRate || b.plays - a.plays)
        .slice(0, 8)
        .map((f) => ({
          label: factionShort(f.faction),
          value: Math.round(f.winRate * 100),
          color: factionColor(f.faction),
        })),
    [factions]
  );

  if (loading) return <Loading />;

  return (
    <div>
      <PageTitle
        title="Hall of Fame"
        subtitle="The complete chronicle of the Imperium"
        right={
          <Link href="/games/new" className="btn-gold">
            + Log a game
          </Link>
        }
      />

      {!isSupabaseConfigured ? (
        <Empty>
          Connect your Supabase database (see the README) to begin chronicling
          your games.
        </Empty>
      ) : games.length === 0 ? (
        <Empty>
          No games logged yet.{" "}
          <Link href="/games/new" className="text-gold underline">
            Log your first game
          </Link>{" "}
          to ignite the chronicle.
        </Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Games played" value={totals.totalGames} />
            <StatCard
              label="Hours at the table"
              value={Math.round(totals.totalHours)}
              hint={`avg ${totals.avgDuration.toFixed(1)}h / game`}
            />
            <StatCard label="Commanders" value={players.length} />
            <StatCard
              label="Factions seen"
              value={factions.length}
              hint="of 26 total"
            />
          </div>

          <Section title="All-Time Leaderboard">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-nebula-soft/60">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Player</th>
                    <th className="py-2 pr-2 text-right">Games</th>
                    <th className="py-2 pr-2 text-right">Wins</th>
                    <th className="py-2 pr-2 text-right">Win %</th>
                    <th className="py-2 pr-2 text-right">Avg VP</th>
                    <th className="py-2 pr-2 text-right">Avg Pos</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((row, i) => (
                    <tr
                      key={row.player.id}
                      className="border-t border-nebula-deep/20 hover:bg-white/5"
                    >
                      <td className="py-2 pr-2 text-nebula-soft/60">
                        {i === 0 ? "👑" : i + 1}
                      </td>
                      <td className="py-2 pr-2">
                        <Link
                          href={`/players/${row.player.id}`}
                          className="font-semibold text-gold hover:underline"
                        >
                          {row.player.name}
                        </Link>
                      </td>
                      <td className="py-2 pr-2 text-right">{row.games}</td>
                      <td className="py-2 pr-2 text-right">{row.wins}</td>
                      <td className="py-2 pr-2 text-right">
                        {Math.round(row.winRate * 100)}%
                      </td>
                      <td className="py-2 pr-2 text-right">
                        {row.avgVp.toFixed(1)}
                      </td>
                      <td className="py-2 pr-2 text-right">
                        {row.avgPosition.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Most Played Factions">
              <SimpleBarChart data={mostPlayed} />
            </Section>
            <Section title="Faction Win Rates">
              <SimpleBarChart data={bestWinRates} suffix="%" />
            </Section>
          </div>
        </>
      )}
    </div>
  );
}
