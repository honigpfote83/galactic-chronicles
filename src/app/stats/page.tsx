"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchFullGames, fetchPlayers } from "@/lib/data";
import { FullGame, Player } from "@/lib/types";
import { flavourStats } from "@/lib/stats";
import { factionShort } from "@/lib/factions";
import { PageTitle, Section, Loading, Empty } from "@/components/ui";

function FlavourCard({
  emoji,
  title,
  name,
  detail,
  href,
}: {
  emoji: string;
  title: string;
  name: string;
  detail: string;
  href?: string;
}) {
  const inner = (
    <div className="panel panel-hover h-full p-5">
      <div className="text-3xl">{emoji}</div>
      <h3 className="heading mt-2 text-lg text-nebula-soft">{title}</h3>
      <div className="heading mt-1 text-2xl text-gold">{name}</div>
      <p className="mt-1 text-sm text-nebula-soft/70">{detail}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default function StatsPage() {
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

  const flavour = useMemo(() => flavourStats(games, players), [games, players]);

  if (loading) return <Loading />;
  if (games.length === 0)
    return (
      <div>
        <PageTitle title="Flavour Stats" />
        <Empty>Log some games to unlock the legends of the table.</Empty>
      </div>
    );

  return (
    <div>
      <PageTitle
        title="Flavour Stats"
        subtitle="The legends, the heartbreaks, the marathons"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
        {flavour.diplomat && (
          <FlavourCard
            emoji="🕊️"
            title="The Diplomat"
            name={flavour.diplomat.player.name}
            detail={`${flavour.diplomat.games} games played, still chasing a first win`}
            href={`/players/${flavour.diplomat.player.id}`}
          />
        )}
        {flavour.kingmaker && (
          <FlavourCard
            emoji="🤝"
            title="The Kingmaker"
            name={flavour.kingmaker.player.name}
            detail={`Finished 2nd ${flavour.kingmaker.seconds} time${
              flavour.kingmaker.seconds === 1 ? "" : "s"
            } — so close, so often`}
            href={`/players/${flavour.kingmaker.player.id}`}
          />
        )}
        {flavour.loyalty && (
          <FlavourCard
            emoji="💛"
            title="Faction Loyalty"
            name={flavour.loyalty.player.name}
            detail={`Played ${factionShort(flavour.loyalty.faction)} ${
              flavour.loyalty.times
            } times`}
            href={`/players/${flavour.loyalty.player.id}`}
          />
        )}
        {flavour.longestByHours?.game.duration_hours != null && (
          <FlavourCard
            emoji="⏳"
            title="Longest Game (Time)"
            name={`${flavour.longestByHours.game.duration_hours}h`}
            detail={`Played on ${flavour.longestByHours.game.date_played}`}
            href={`/games/${flavour.longestByHours.game.id}`}
          />
        )}
        {flavour.longestByRounds && flavour.longestByRounds.rounds > 0 && (
          <FlavourCard
            emoji="🔁"
            title="Longest Game (Rounds)"
            name={`${flavour.longestByRounds.rounds} rounds`}
            detail={`Played on ${flavour.longestByRounds.game.game.date_played}`}
            href={`/games/${flavour.longestByRounds.game.game.id}`}
          />
        )}
      </div>

      <div className="mt-6">
        <Section title="About these stats">
          <p className="text-sm text-nebula-soft/70">
            These flavour awards are computed live from every logged game. The
            Diplomat honours the most-seasoned player without a win, the
            Kingmaker collects silver medals, and Faction Loyalty celebrates
            sticking with what you love. Keep logging to watch the legends shift.
          </p>
        </Section>
      </div>
    </div>
  );
}
