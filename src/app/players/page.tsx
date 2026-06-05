"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchFullGames, fetchPlayers } from "@/lib/data";
import { FullGame, Player } from "@/lib/types";
import { leaderboard } from "@/lib/stats";
import { PageTitle, Loading, Empty } from "@/components/ui";

export default function PlayersPage() {
  const [games, setGames] = useState<FullGame[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [g, p] = await Promise.all([fetchFullGames(), fetchPlayers(true)]);
        setGames(g);
        setPlayers(p);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const board = useMemo(() => leaderboard(games, players), [games, players]);
  const statsById = useMemo(
    () => new Map(board.map((r) => [r.player.id, r])),
    [board]
  );

  if (loading) return <Loading />;

  return (
    <div>
      <PageTitle title="Commanders" subtitle="Tap a player for their full dossier" />
      {players.length === 0 ? (
        <Empty>No players yet. Add some at /admin.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => {
            const s = statsById.get(p.id);
            return (
              <Link
                key={p.id}
                href={`/players/${p.id}`}
                className="panel panel-hover p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="heading text-xl text-gold">{p.name}</h3>
                  {!p.is_active && (
                    <span className="chip text-nebula-soft/50">inactive</span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="heading text-lg text-white">
                      {s?.games ?? 0}
                    </div>
                    <div className="text-[10px] uppercase text-nebula-soft/60">
                      Games
                    </div>
                  </div>
                  <div>
                    <div className="heading text-lg text-white">
                      {s?.wins ?? 0}
                    </div>
                    <div className="text-[10px] uppercase text-nebula-soft/60">
                      Wins
                    </div>
                  </div>
                  <div>
                    <div className="heading text-lg text-white">
                      {s ? Math.round(s.winRate * 100) : 0}%
                    </div>
                    <div className="text-[10px] uppercase text-nebula-soft/60">
                      Win rate
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
