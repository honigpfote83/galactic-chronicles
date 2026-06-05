"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createLiveSession,
  fetchLiveSessions,
  fetchPlayers,
} from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { LiveSession, LivePlayerSlot, Player } from "@/lib/types";
import { FACTIONS } from "@/lib/factions";
import { PageTitle, Section, Loading, Empty } from "@/components/ui";

export default function LiveListPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [vpTarget, setVpTarget] = useState(10);
  const [selected, setSelected] = useState<Record<string, string>>({}); // playerId -> faction

  async function load() {
    try {
      const [s, p] = await Promise.all([fetchLiveSessions(), fetchPlayers(false)]);
      setSessions(s);
      setPlayers(p);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  const slots: LivePlayerSlot[] = useMemo(
    () =>
      Object.entries(selected).map(([playerId, faction]) => ({
        playerId,
        name: players.find((p) => p.id === playerId)?.name ?? "?",
        faction,
        vp: 0,
      })),
    [selected, players]
  );

  function togglePlayer(p: Player) {
    setSelected((s) => {
      const next = { ...s };
      if (next[p.id] != null) {
        delete next[p.id];
      } else {
        const used = new Set(Object.values(next));
        next[p.id] = FACTIONS.find((f) => !used.has(f.name))?.name ?? "";
      }
      return next;
    });
  }

  async function create() {
    if (slots.length < 2) return;
    setCreating(true);
    setError(null);
    try {
      const session = await createLiveSession(
        name || `Session ${new Date().toLocaleDateString()}`,
        { vpTarget, round: 1, slots, log: [] }
      );
      router.push(`/live/${session.id}`);
    } catch (e: any) {
      setError(e.message ?? String(e));
      setCreating(false);
    }
  }

  if (loading) return <Loading />;

  const active = sessions.filter((s) => s.is_active);

  return (
    <div>
      <PageTitle
        title="Live Tracker"
        subtitle="Track VP live during a game — synced across every phone at the table"
      />

      {!isSupabaseConfigured ? (
        <Empty>Connect Supabase first (see README) to use the live tracker.</Empty>
      ) : (
        <>
          {active.length > 0 && (
            <Section title="Active Sessions">
              <div className="space-y-2">
                {active.map((s) => (
                  <Link
                    key={s.id}
                    href={`/live/${s.id}`}
                    className="panel panel-hover flex items-center justify-between p-4"
                  >
                    <div>
                      <div className="heading text-lg text-gold">{s.name}</div>
                      <div className="text-xs text-nebula-soft/60">
                        {s.state.slots?.length ?? 0} players · round{" "}
                        {s.state.round ?? 1}
                      </div>
                    </div>
                    <span className="btn-ghost">Open →</span>
                  </Link>
                ))}
              </div>
            </Section>
          )}

          <Section title="Start a New Session">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Session name</label>
                <input
                  className="input"
                  placeholder="Friday Night Imperium"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="label">VP target</label>
                <div className="flex gap-2">
                  {[10, 14].map((v) => (
                    <button
                      key={v}
                      onClick={() => setVpTarget(v)}
                      className={vpTarget === v ? "btn-gold flex-1" : "btn-ghost flex-1"}
                    >
                      {v} VP
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="label">Players</label>
              <div className="flex flex-wrap gap-2">
                {players.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => togglePlayer(p)}
                    className={selected[p.id] != null ? "btn-nebula" : "btn-ghost"}
                  >
                    {selected[p.id] != null ? "✓ " : ""}
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {slots.length > 0 && (
              <div className="mt-4 space-y-2">
                {slots.map((slot) => (
                  <div key={slot.playerId} className="flex items-center gap-3">
                    <span className="w-28 text-sm text-gold">{slot.name}</span>
                    <select
                      className="input max-w-xs"
                      value={slot.faction}
                      onChange={(e) =>
                        setSelected((s) => ({
                          ...s,
                          [slot.playerId as string]: e.target.value,
                        }))
                      }
                    >
                      <option value="">— faction —</option>
                      {FACTIONS.map((f) => (
                        <option key={f.slug} value={f.name}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
            <button
              className="btn-gold mt-4"
              onClick={create}
              disabled={creating || slots.length < 2}
            >
              {creating ? "Creating…" : "🚀 Start Session"}
            </button>
            {slots.length < 2 && (
              <p className="mt-2 text-xs text-gold-soft">Pick at least 2 players.</p>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
