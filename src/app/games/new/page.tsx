"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchPlayers } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { Player } from "@/lib/types";
import { FACTIONS } from "@/lib/factions";
import {
  WizardState,
  initialWizardState,
  runningVp,
  leaderId,
  emptyRound,
  saveGame,
  tempId,
} from "@/lib/wizard";
import { PageTitle, Loading, Empty } from "@/components/ui";
import HexMap, { ringsForPlayers, HomeAssignment } from "@/components/HexMap";
import { factionColor, factionShort } from "@/lib/factions";

const STEPS = ["Setup", "Galaxy Map", "Scoring", "Game End"];

export default function NewGamePage() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<WizardState>(initialWizardState());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setPlayers(await fetchPlayers(false));
        // Prefill from a finalized Live Tracker session, if present.
        const raw =
          typeof window !== "undefined"
            ? window.sessionStorage.getItem("gc_live_prefill")
            : null;
        if (raw) {
          window.sessionStorage.removeItem("gc_live_prefill");
          const pre = JSON.parse(raw) as Partial<WizardState>;
          setState((s) => ({ ...s, ...pre }));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const nameById = useMemo(
    () => new Map(players.map((p) => [p.id, p.name])),
    [players]
  );

  const totals = useMemo(() => runningVp(state), [state]);

  function patch(p: Partial<WizardState>) {
    setState((s) => ({ ...s, ...p }));
  }

  // ---- participant helpers ----
  function toggleParticipant(player: Player) {
    setState((s) => {
      const exists = s.participants.find((p) => p.player_id === player.id);
      if (exists) {
        return {
          ...s,
          participants: s.participants
            .filter((p) => p.player_id !== player.id)
            .map((p, i) => ({ ...p, seat_position: i + 1 })),
        };
      }
      const usedFactions = new Set(s.participants.map((p) => p.faction));
      const nextFaction =
        FACTIONS.find((f) => !usedFactions.has(f.name))?.name ?? "";
      return {
        ...s,
        participants: [
          ...s.participants,
          {
            player_id: player.id,
            faction: nextFaction,
            seat_position: s.participants.length + 1,
          },
        ],
      };
    });
  }

  function setFaction(pid: string, faction: string) {
    patch({
      participants: state.participants.map((p) =>
        p.player_id === pid ? { ...p, faction } : p
      ),
    });
  }

  function setSeat(pid: string, seat: number) {
    patch({
      participants: state.participants.map((p) =>
        p.player_id === pid ? { ...p, seat_position: seat } : p
      ),
    });
  }

  const homes: HomeAssignment[] = useMemo(
    () =>
      [...state.participants]
        .sort((a, b) => a.seat_position - b.seat_position)
        .map((p) => ({
          label: `${nameById.get(p.player_id) ?? "?"} · ${factionShort(p.faction)}`,
          color: factionColor(p.faction),
        })),
    [state.participants, nameById]
  );

  // ---- validation per step ----
  const canNext = useMemo(() => {
    if (step === 0) {
      return (
        state.participants.length >= 2 &&
        state.participants.every((p) => p.faction)
      );
    }
    return true;
  }, [step, state]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      // Default final VP to running totals where unset.
      const finalVp = { ...state.finalVp };
      state.participants.forEach((p) => {
        if (finalVp[p.player_id] == null)
          finalVp[p.player_id] = totals[p.player_id] ?? 0;
      });
      const winner = state.winner_player_id ?? leaderId(totals);
      const id = await saveGame({ ...state, finalVp, winner_player_id: winner });
      router.push(`/games/${id}`);
    } catch (e: any) {
      setError(e.message ?? String(e));
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  if (!isSupabaseConfigured)
    return (
      <div>
        <PageTitle title="Log a Game" />
        <Empty>Connect Supabase first (see README) to log games.</Empty>
      </div>
    );

  if (players.length === 0)
    return (
      <div>
        <PageTitle title="Log a Game" />
        <Empty>Add players at /admin before logging a game.</Empty>
      </div>
    );

  const rings = ringsForPlayers(Math.max(state.participants.length, 3));

  return (
    <div>
      <PageTitle title="Log a Game" subtitle={`Step ${step + 1} of 4 · ${STEPS[step]}`} />

      {/* Step indicator */}
      <div className="mb-6 flex gap-2">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full ${
              i <= step ? "bg-gold" : "bg-nebula-deep/40"
            }`}
          />
        ))}
      </div>

      {/* ---------------- STEP 1: SETUP ---------------- */}
      {step === 0 && (
        <div className="space-y-6">
          <div className="panel p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Date played</label>
                <input
                  type="date"
                  className="input"
                  value={state.date_played}
                  onChange={(e) => patch({ date_played: e.target.value })}
                />
              </div>
              <div>
                <label className="label">VP target</label>
                <div className="flex gap-2">
                  {[10, 14].map((v) => (
                    <button
                      key={v}
                      onClick={() => patch({ vp_target: v })}
                      className={
                        state.vp_target === v ? "btn-gold flex-1" : "btn-ghost flex-1"
                      }
                    >
                      {v} VP
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Duration (hours)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  className="input"
                  placeholder="e.g. 6.5"
                  value={state.duration_hours}
                  onChange={(e) => patch({ duration_hours: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-4 flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={state.uses_pok}
                  onChange={(e) => patch({ uses_pok: e.target.checked })}
                />
                Prophecy of Kings
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={state.uses_codex}
                  onChange={(e) => patch({ uses_codex: e.target.checked })}
                />
                Codex
              </label>
            </div>
          </div>

          <div className="panel p-5">
            <h2 className="heading mb-3 text-lg text-nebula-soft">
              Who played? <span className="text-sm text-nebula-soft/50">(tap to add)</span>
            </h2>
            <div className="mb-4 flex flex-wrap gap-2">
              {players.map((p) => {
                const on = state.participants.some((x) => x.player_id === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleParticipant(p)}
                    className={on ? "btn-nebula" : "btn-ghost"}
                  >
                    {on ? "✓ " : ""}
                    {p.name}
                  </button>
                );
              })}
            </div>

            {state.participants.length > 0 && (
              <div className="space-y-2">
                {[...state.participants]
                  .sort((a, b) => a.seat_position - b.seat_position)
                  .map((p) => (
                    <div
                      key={p.player_id}
                      className="flex flex-wrap items-center gap-3 rounded-lg border border-nebula-deep/30 bg-abyss/40 p-3"
                    >
                      <span className="w-24 font-semibold text-gold">
                        {nameById.get(p.player_id)}
                      </span>
                      <select
                        className="input max-w-xs flex-1"
                        value={p.faction}
                        onChange={(e) => setFaction(p.player_id, e.target.value)}
                      >
                        <option value="">— faction —</option>
                        {FACTIONS.map((f) => (
                          <option key={f.slug} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 text-xs text-nebula-soft/70">
                        Seat
                        <input
                          type="number"
                          min={1}
                          max={state.participants.length}
                          className="input w-16"
                          value={p.seat_position}
                          onChange={(e) =>
                            setSeat(p.player_id, Number(e.target.value))
                          }
                        />
                      </label>
                    </div>
                  ))}
              </div>
            )}
            {state.participants.length < 2 && (
              <p className="mt-3 text-xs text-gold-soft">
                Select at least 2 players to continue.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ---------------- STEP 2: MAP ---------------- */}
      {step === 1 && (
        <div className="panel p-5">
          <p className="mb-4 text-sm text-nebula-soft/70">
            Type each system&apos;s tile code into its hex (e.g. <code>18</code>,{" "}
            <code>79</code>, <code>A4</code>). The center is Mecatol Rex. Coloured
            hexes around the rim are home systems. Leave blanks where you like.
          </p>
          <HexMap
            rings={rings}
            value={state.map_data}
            editable
            homes={homes}
            onChange={(key, code) =>
              setState((s) => ({
                ...s,
                map_data: { ...s.map_data, [key]: code },
              }))
            }
          />
        </div>
      )}

      {/* ---------------- STEP 3: SCORING ---------------- */}
      {step === 2 && (
        <ScoringStep
          state={state}
          setState={setState}
          totals={totals}
          nameById={nameById}
        />
      )}

      {/* ---------------- STEP 4: END ---------------- */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="panel p-5">
            <label className="label">Winner</label>
            <select
              className="input max-w-sm"
              value={state.winner_player_id ?? leaderId(totals) ?? ""}
              onChange={(e) => patch({ winner_player_id: e.target.value })}
            >
              {state.participants.map((p) => (
                <option key={p.player_id} value={p.player_id}>
                  {nameById.get(p.player_id)} ({totals[p.player_id] ?? 0} VP)
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-nebula-soft/50">
              Auto-suggested from the highest VP total — change it if needed.
            </p>
          </div>

          <div className="panel p-5">
            <h2 className="heading mb-3 text-lg text-nebula-soft">Final VP</h2>
            <div className="space-y-2">
              {state.participants.map((p) => (
                <div key={p.player_id} className="flex items-center gap-3">
                  <span className="w-28 text-sm">{nameById.get(p.player_id)}</span>
                  <input
                    type="number"
                    className="input w-24"
                    value={state.finalVp[p.player_id] ?? totals[p.player_id] ?? 0}
                    onChange={(e) =>
                      patch({
                        finalVp: {
                          ...state.finalVp,
                          [p.player_id]: Number(e.target.value),
                        },
                      })
                    }
                  />
                  <span className="text-xs text-nebula-soft/50">
                    (tracked: {totals[p.player_id] ?? 0})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-5">
            <label className="label">Session notes (optional)</label>
            <textarea
              className="input min-h-[120px]"
              placeholder="Memorable betrayals, clutch plays, table talk…"
              value={state.session_notes}
              onChange={(e) => patch({ session_notes: e.target.value })}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}
        </div>
      )}

      {/* ---------------- NAV ---------------- */}
      <div className="mt-8 flex items-center justify-between">
        <button
          className="btn-ghost"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          ← Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            className="btn-gold"
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext}
          >
            Next →
          </button>
        ) : (
          <button className="btn-gold" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "🏆 Save game"}
          </button>
        )}
      </div>
    </div>
  );
}

// ===========================================================================
//  STEP 3 — Round-by-round scoring (its own component for clarity)
// ===========================================================================
function ScoringStep({
  state,
  setState,
  totals,
  nameById,
}: {
  state: WizardState;
  setState: React.Dispatch<React.SetStateAction<WizardState>>;
  totals: Record<string, number>;
  nameById: Map<string, string>;
}) {
  function updateRound(roundIdx: number, updater: (r: WizardState["rounds"][number]) => WizardState["rounds"][number]) {
    setState((s) => ({
      ...s,
      rounds: s.rounds.map((r, i) => (i === roundIdx ? updater(r) : r)),
    }));
  }

  function addRound() {
    setState((s) =>
      s.rounds.length >= 7
        ? s
        : { ...s, rounds: [...s.rounds, emptyRound(s.rounds.length + 1)] }
    );
  }

  return (
    <div className="space-y-6">
      {/* Live VP table */}
      <div className="panel p-4">
        <h2 className="heading mb-2 text-sm uppercase tracking-widest text-nebula-soft/70">
          Running VP
        </h2>
        <div className="flex flex-wrap gap-2">
          {state.participants.map((p) => (
            <span
              key={p.player_id}
              className="chip border-gold/40 text-base text-gold"
            >
              {nameById.get(p.player_id)}: {totals[p.player_id] ?? 0}
            </span>
          ))}
        </div>
      </div>

      {state.rounds.map((round, ri) => (
        <div key={ri} className="panel p-5">
          <h3 className="heading mb-3 text-lg text-gold">
            Round {round.round_number}
          </h3>

          {/* Public objectives */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label mb-0">Public objectives revealed</span>
              <button
                className="btn-ghost px-2 py-1 text-xs"
                onClick={() =>
                  updateRound(ri, (r) => ({
                    ...r,
                    publicObjectives: [
                      ...r.publicObjectives,
                      { tempId: tempId(), name: "", stage: 1, scoredBy: [] },
                    ],
                  }))
                }
              >
                + Objective
              </button>
            </div>
            {round.publicObjectives.map((obj) => (
              <div
                key={obj.tempId}
                className="mb-2 rounded-lg border border-nebula-deep/30 bg-abyss/40 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="input flex-1"
                    placeholder="Objective name"
                    value={obj.name}
                    onChange={(e) =>
                      updateRound(ri, (r) => ({
                        ...r,
                        publicObjectives: r.publicObjectives.map((o) =>
                          o.tempId === obj.tempId
                            ? { ...o, name: e.target.value }
                            : o
                        ),
                      }))
                    }
                  />
                  <select
                    className="input w-28"
                    value={obj.stage}
                    onChange={(e) =>
                      updateRound(ri, (r) => ({
                        ...r,
                        publicObjectives: r.publicObjectives.map((o) =>
                          o.tempId === obj.tempId
                            ? { ...o, stage: Number(e.target.value) }
                            : o
                        ),
                      }))
                    }
                  >
                    <option value={1}>Stage I</option>
                    <option value={2}>Stage II</option>
                  </select>
                  <button
                    className="btn-ghost px-2 py-1 text-xs"
                    onClick={() =>
                      updateRound(ri, (r) => ({
                        ...r,
                        publicObjectives: r.publicObjectives.filter(
                          (o) => o.tempId !== obj.tempId
                        ),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="mr-1 text-xs text-nebula-soft/60">
                    Scored by:
                  </span>
                  {state.participants.map((p) => {
                    const on = obj.scoredBy.includes(p.player_id);
                    return (
                      <button
                        key={p.player_id}
                        className={`chip ${
                          on ? "border-gold/60 text-gold" : "text-nebula-soft/60"
                        }`}
                        onClick={() =>
                          updateRound(ri, (r) => ({
                            ...r,
                            publicObjectives: r.publicObjectives.map((o) =>
                              o.tempId === obj.tempId
                                ? {
                                    ...o,
                                    scoredBy: on
                                      ? o.scoredBy.filter(
                                          (x) => x !== p.player_id
                                        )
                                      : [...o.scoredBy, p.player_id],
                                  }
                                : o
                            ),
                          }))
                        }
                      >
                        {nameById.get(p.player_id)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Secrets */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label mb-0">Secret objectives scored</span>
              <button
                className="btn-ghost px-2 py-1 text-xs"
                onClick={() =>
                  updateRound(ri, (r) => ({
                    ...r,
                    secrets: [
                      ...r.secrets,
                      {
                        tempId: tempId(),
                        player_id: state.participants[0]?.player_id ?? "",
                        note: "",
                      },
                    ],
                  }))
                }
              >
                + Secret
              </button>
            </div>
            {round.secrets.map((sec) => (
              <div key={sec.tempId} className="mb-2 flex flex-wrap items-center gap-2">
                <select
                  className="input w-40"
                  value={sec.player_id}
                  onChange={(e) =>
                    updateRound(ri, (r) => ({
                      ...r,
                      secrets: r.secrets.map((x) =>
                        x.tempId === sec.tempId
                          ? { ...x, player_id: e.target.value }
                          : x
                      ),
                    }))
                  }
                >
                  {state.participants.map((p) => (
                    <option key={p.player_id} value={p.player_id}>
                      {nameById.get(p.player_id)}
                    </option>
                  ))}
                </select>
                <input
                  className="input flex-1"
                  placeholder="name (optional)"
                  value={sec.note}
                  onChange={(e) =>
                    updateRound(ri, (r) => ({
                      ...r,
                      secrets: r.secrets.map((x) =>
                        x.tempId === sec.tempId
                          ? { ...x, note: e.target.value }
                          : x
                      ),
                    }))
                  }
                />
                <button
                  className="btn-ghost px-2 py-1 text-xs"
                  onClick={() =>
                    updateRound(ri, (r) => ({
                      ...r,
                      secrets: r.secrets.filter((x) => x.tempId !== sec.tempId),
                    }))
                  }
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Imperial */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="label mb-0">Imperial / other points</span>
              <button
                className="btn-ghost px-2 py-1 text-xs"
                onClick={() =>
                  updateRound(ri, (r) => ({
                    ...r,
                    imperials: [
                      ...r.imperials,
                      {
                        tempId: tempId(),
                        player_id: state.participants[0]?.player_id ?? "",
                        points: 1,
                      },
                    ],
                  }))
                }
              >
                + Imperial
              </button>
            </div>
            {round.imperials.map((imp) => (
              <div key={imp.tempId} className="mb-2 flex flex-wrap items-center gap-2">
                <select
                  className="input w-40"
                  value={imp.player_id}
                  onChange={(e) =>
                    updateRound(ri, (r) => ({
                      ...r,
                      imperials: r.imperials.map((x) =>
                        x.tempId === imp.tempId
                          ? { ...x, player_id: e.target.value }
                          : x
                      ),
                    }))
                  }
                >
                  {state.participants.map((p) => (
                    <option key={p.player_id} value={p.player_id}>
                      {nameById.get(p.player_id)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  className="input w-20"
                  value={imp.points}
                  onChange={(e) =>
                    updateRound(ri, (r) => ({
                      ...r,
                      imperials: r.imperials.map((x) =>
                        x.tempId === imp.tempId
                          ? { ...x, points: Number(e.target.value) }
                          : x
                      ),
                    }))
                  }
                />
                <span className="text-xs text-nebula-soft/50">VP</span>
                <button
                  className="btn-ghost px-2 py-1 text-xs"
                  onClick={() =>
                    updateRound(ri, (r) => ({
                      ...r,
                      imperials: r.imperials.filter(
                        (x) => x.tempId !== imp.tempId
                      ),
                    }))
                  }
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {state.rounds.length < 7 && (
        <button className="btn-nebula w-full" onClick={addRound}>
          + Add Round {state.rounds.length + 1}
        </button>
      )}
    </div>
  );
}
