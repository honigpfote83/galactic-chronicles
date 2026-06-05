"use client";

import { useEffect, useState } from "react";
import { addPlayer, fetchPlayers, setPlayerActive } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { Player } from "@/lib/types";
import { PageTitle, Section, Loading } from "@/components/ui";

export default function AdminPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setPlayers(await fetchPlayers(true));
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await addPlayer(trimmed);
      setName("");
      await load();
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(p: Player) {
    try {
      await setPlayerActive(p.id, !p.is_active);
      await load();
    } catch (e: any) {
      setError(e.message ?? String(e));
    }
  }

  return (
    <div>
      <PageTitle
        title="Admin · Players"
        subtitle="Add new commanders when they join the friend group. No login required."
      />

      {!isSupabaseConfigured && (
        <div className="panel mb-6 p-4 text-sm text-gold-soft">
          Connect Supabase first (see README) to manage players.
        </div>
      )}

      <Section title="Add a new player">
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="label">Player name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Yssaril Steve"
              disabled={!isSupabaseConfigured}
            />
          </div>
          <button
            className="btn-gold"
            disabled={busy || !isSupabaseConfigured}
          >
            {busy ? "Adding…" : "Add player"}
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </Section>

      <Section title={`Roster (${players.length})`}>
        {loading ? (
          <Loading />
        ) : players.length === 0 ? (
          <p className="text-nebula-soft/60">No players yet.</p>
        ) : (
          <ul className="divide-y divide-nebula-deep/30">
            {players.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between py-2"
              >
                <span
                  className={
                    p.is_active ? "text-white" : "text-nebula-soft/40 line-through"
                  }
                >
                  {p.name}
                </span>
                <button
                  onClick={() => toggle(p)}
                  className="btn-ghost px-3 py-1 text-xs"
                >
                  {p.is_active ? "Deactivate" : "Reactivate"}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-nebula-soft/50">
          Deactivated players stay in past games and stats, but are hidden from
          new game forms.
        </p>
      </Section>
    </div>
  );
}
