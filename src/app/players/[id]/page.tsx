"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { fetchFullGames, fetchPlayers } from "@/lib/data";
import { FullGame, Player } from "@/lib/types";
import { playerProfile } from "@/lib/stats";
import { factionColor, factionShort } from "@/lib/factions";
import { PageTitle, StatCard, Section, Loading, Empty } from "@/components/ui";
import SimpleBarChart from "@/components/charts/SimpleBarChart";

export default function PlayerProfilePage() {
  const params = useParams();
  const id = params.id as string;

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

  const profile = useMemo(
    () => playerProfile(games, players, id),
    [games, players, id]
  );

  if (loading) return <Loading />;
  if (!profile) return <Empty>Player not found.</Empty>;

  const vpTrend = profile.timeline.map((t, i) => ({
    label: `#${i + 1}`,
    value: t.vp,
    color: t.won ? "#e8b923" : "#8a4fff",
  }));

  return (
    <div>
      <PageTitle
        title={profile.player.name}
        subtitle="Commander dossier"
        right={
          <Link href="/players" className="btn-ghost">
            ← All players
          </Link>
        }
      />

      {profile.gamesPlayed === 0 ? (
        <Empty>{profile.player.name} hasn&apos;t played any logged games yet.</Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Games" value={profile.gamesPlayed} />
            <StatCard
              label="Wins"
              value={profile.wins}
              hint={`${Math.round(profile.winRate * 100)}% win rate`}
            />
            <StatCard label="Avg VP" value={profile.avgVp.toFixed(1)} />
            <StatCard
              label="Participation"
              value={`${Math.round(profile.participationRate * 100)}%`}
              hint="of all games"
            />
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard
              label="🧠 Galaxy Brain"
              value={profile.galaxyBrain}
              hint="secret objectives scored"
            />
            <StatCard
              label="Biggest Win"
              value={profile.biggestWin ? `${profile.biggestWin.vp} VP` : "—"}
              hint={
                profile.biggestWin
                  ? factionShort(profile.biggestWin.faction)
                  : "no wins yet"
              }
            />
            <StatCard
              label="Closest Win"
              value={
                profile.closestWin
                  ? factionShort(profile.closestWin.faction)
                  : "—"
              }
              hint={profile.closestWin ? profile.closestWin.date : "no wins yet"}
            />
            <StatCard
              label="Best Loss"
              value={profile.bestLoss ? `${profile.bestLoss.vp} VP` : "—"}
              hint="most VP without winning"
            />
          </div>

          <Section title="VP per game (chronological)">
            <SimpleBarChart data={vpTrend} suffix=" VP" />
            {profile.bestFaction && (
              <p className="mt-3 text-sm text-nebula-soft/70">
                Most successful faction:{" "}
                <span className="font-semibold text-gold">
                  {profile.bestFaction.faction}
                </span>{" "}
                ({profile.bestFaction.wins} win
                {profile.bestFaction.wins === 1 ? "" : "s"} in{" "}
                {profile.bestFaction.plays})
              </p>
            )}
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Faction History">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-nebula-soft/60">
                    <th className="py-2">Faction</th>
                    <th className="py-2 text-right">Plays</th>
                    <th className="py-2 text-right">Wins</th>
                    <th className="py-2 text-right">Best VP</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.factionHistory.map((f) => (
                    <tr
                      key={f.faction}
                      className="border-t border-nebula-deep/20"
                    >
                      <td className="py-2">
                        <span
                          className="mr-2 inline-block h-2 w-2 rounded-full"
                          style={{ background: factionColor(f.faction) }}
                        />
                        {factionShort(f.faction)}
                      </td>
                      <td className="py-2 text-right">{f.plays}</td>
                      <td className="py-2 text-right">{f.wins}</td>
                      <td className="py-2 text-right">{f.bestVp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>

            <Section title="Head-to-Head">
              {profile.headToHead.length === 0 ? (
                <p className="text-nebula-soft/60">No shared games yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-nebula-soft/60">
                      <th className="py-2">Opponent</th>
                      <th className="py-2 text-right">Shared</th>
                      <th className="py-2 text-right">Finished above</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.headToHead.map((h) => (
                      <tr
                        key={h.opponent.id}
                        className="border-t border-nebula-deep/20"
                      >
                        <td className="py-2">
                          <Link
                            href={`/players/${h.opponent.id}`}
                            className="text-nebula-soft hover:text-gold"
                          >
                            {h.opponent.name}
                          </Link>
                        </td>
                        <td className="py-2 text-right">{h.shared}</td>
                        <td className="py-2 text-right">
                          {h.winsAgainst}/{h.shared}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Section>
          </div>

          <Section title="Game Log">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-nebula-soft/60">
                    <th className="py-2">Date</th>
                    <th className="py-2">Faction</th>
                    <th className="py-2 text-right">VP</th>
                    <th className="py-2 text-right">Pos</th>
                    <th className="py-2 text-right">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {[...profile.timeline].reverse().map((t, i) => (
                    <tr
                      key={i}
                      className="border-t border-nebula-deep/20 hover:bg-white/5"
                    >
                      <td className="py-2">
                        <Link
                          href={`/games/${t.game.game.id}`}
                          className="text-nebula-soft hover:text-gold"
                        >
                          {t.date}
                        </Link>
                      </td>
                      <td className="py-2">{factionShort(t.faction)}</td>
                      <td className="py-2 text-right">{t.vp}</td>
                      <td className="py-2 text-right">{t.position}</td>
                      <td className="py-2 text-right">
                        {t.won ? (
                          <span className="text-gold">👑 Win</span>
                        ) : (
                          <span className="text-nebula-soft/50">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
