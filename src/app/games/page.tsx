"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchFullGames, fetchPlayers } from "@/lib/data";
import { FullGame, Player } from "@/lib/types";
import { standings, winnerId } from "@/lib/stats";
import { factionShort } from "@/lib/factions";
import { PageTitle, Loading, Empty } from "@/components/ui";

export default function GamesPage() {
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

  const nameById = useMemo(
    () => new Map(players.map((p) => [p.id, p.name])),
    [players]
  );

  if (loading) return <Loading />;

  return (
    <div>
      <PageTitle
        title="Game Archive"
        subtitle={`${games.length} game${games.length === 1 ? "" : "s"} chronicled`}
        right={
          <Link href="/games/new" className="btn-gold">
            + Log a game
          </Link>
        }
      />

      {games.length === 0 ? (
        <Empty>
          No games yet.{" "}
          <Link href="/games/new" className="text-gold underline">
            Log the first one
          </Link>
          .
        </Empty>
      ) : (
        <div className="space-y-3">
          {games.map((fg) => {
            const s = standings(fg);
            const wId = winnerId(fg);
            const winner = wId ? nameById.get(wId) : null;
            const winnerFaction = s.find((x) => x.playerId === wId)?.faction;
            return (
              <Link
                key={fg.game.id}
                href={`/games/${fg.game.id}`}
                className="panel panel-hover flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <div className="heading text-lg text-white">
                    {fg.game.date_played}
                  </div>
                  <div className="text-xs text-nebula-soft/60">
                    {fg.players.length} players · VP {fg.game.vp_target} ·{" "}
                    {fg.game.duration_hours
                      ? `${fg.game.duration_hours}h`
                      : "duration n/a"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {s.map((row) => (
                    <span
                      key={row.playerId}
                      className={`chip ${
                        row.playerId === wId
                          ? "border-gold/60 text-gold"
                          : "text-nebula-soft/70"
                      }`}
                    >
                      {nameById.get(row.playerId) ?? "?"} {row.vp}
                    </span>
                  ))}
                </div>
                <div className="text-right text-sm">
                  {winner ? (
                    <>
                      <span className="text-gold">👑 {winner}</span>
                      <div className="text-xs text-nebula-soft/50">
                        {winnerFaction && factionShort(winnerFaction)}
                      </div>
                    </>
                  ) : (
                    <span className="text-nebula-soft/40">no winner</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
