"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  endLiveSession,
  fetchLiveSession,
  updateLiveSessionState,
} from "@/lib/data";
import { getSupabase } from "@/lib/supabaseClient";
import { EventType, LiveSession, LiveSessionState } from "@/lib/types";
import { factionColor, factionShort } from "@/lib/factions";
import { PageTitle, Loading, Empty, Section } from "@/components/ui";

const TYPE_LABEL: Record<EventType, string> = {
  public: "Public",
  secret: "Secret",
  imperial: "Imperial",
  other: "Other",
};

export default function LiveSessionPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [session, setSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [synced, setSynced] = useState(false);
  const stateRef = useRef<LiveSessionState | null>(null);

  // Initial load + realtime subscription.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const s = await fetchLiveSession(id);
        if (mounted) {
          setSession(s);
          stateRef.current = s?.state ?? null;
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const sb = getSupabase();
    if (!sb) return;
    const channel = sb
      .channel(`live:${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "live_sessions",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          const next = payload.new as LiveSession;
          stateRef.current = next.state;
          setSession(next);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setSynced(true);
      });

    return () => {
      mounted = false;
      sb.removeChannel(channel);
    };
  }, [id]);

  const commit = useCallback(
    async (next: LiveSessionState) => {
      stateRef.current = next;
      setSession((s) => (s ? { ...s, state: next } : s));
      try {
        await updateLiveSessionState(id, next);
      } catch (e) {
        // best-effort; realtime will reconcile on next change
        console.error(e);
      }
    },
    [id]
  );

  function score(slotIdx: number, type: EventType, delta: number) {
    const st = stateRef.current;
    if (!st) return;
    const slots = st.slots.map((sl, i) =>
      i === slotIdx ? { ...sl, vp: Math.max(0, sl.vp + delta) } : sl
    );
    const log = [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        slotName: st.slots[slotIdx].name,
        type,
        points: delta,
        round: st.round,
        at: new Date().toISOString(),
      },
      ...st.log,
    ].slice(0, 60);
    commit({ ...st, slots, log });
  }

  function setRound(round: number) {
    const st = stateRef.current;
    if (!st) return;
    commit({ ...st, round: Math.max(1, round) });
  }

  async function finalizeToGame() {
    const st = stateRef.current;
    if (!st) return;
    const prefill = {
      date_played: new Date().toISOString().slice(0, 10),
      vp_target: st.vpTarget,
      participants: st.slots
        .filter((s) => s.playerId)
        .map((s, i) => ({
          player_id: s.playerId as string,
          faction: s.faction,
          seat_position: i + 1,
        })),
      finalVp: Object.fromEntries(
        st.slots.filter((s) => s.playerId).map((s) => [s.playerId, s.vp])
      ),
      session_notes: "Imported from Live Tracker.",
    };
    window.sessionStorage.setItem("gc_live_prefill", JSON.stringify(prefill));
    await endLiveSession(id);
    router.push("/games/new");
  }

  async function end() {
    await endLiveSession(id);
    router.push("/live");
  }

  if (loading) return <Loading />;
  if (!session) return <Empty>Session not found.</Empty>;

  const st = session.state;
  const leader = Math.max(0, ...st.slots.map((s) => s.vp));

  return (
    <div>
      <PageTitle
        title={session.name ?? "Live Session"}
        subtitle={`Target ${st.vpTarget} VP`}
        right={
          <div className="flex items-center gap-2">
            <span
              className={`chip ${
                synced ? "border-cosmic/60 text-cosmic" : "text-nebula-soft/50"
              }`}
            >
              {synced ? "● live" : "connecting…"}
            </span>
            <Link href="/live" className="btn-ghost">
              ← Sessions
            </Link>
          </div>
        }
      />

      {!session.is_active && (
        <div className="panel mb-6 p-4 text-sm text-gold-soft">
          This session has ended (read-only).
        </div>
      )}

      {/* Round control */}
      <div className="panel mb-6 flex items-center justify-center gap-4 p-4">
        <button className="btn-ghost" onClick={() => setRound(st.round - 1)}>
          −
        </button>
        <div className="text-center">
          <div className="label mb-0">Round</div>
          <div className="heading text-3xl text-gold">{st.round}</div>
        </div>
        <button className="btn-ghost" onClick={() => setRound(st.round + 1)}>
          +
        </button>
      </div>

      {/* Player scoreboards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {st.slots.map((slot, i) => {
          const isLeader = slot.vp === leader && leader > 0;
          const reached = slot.vp >= st.vpTarget;
          return (
            <div
              key={i}
              className="panel p-5"
              style={{ borderColor: `${factionColor(slot.faction)}55` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="heading text-xl text-white">
                    {isLeader && "👑 "}
                    {slot.name}
                  </div>
                  <div
                    className="text-xs"
                    style={{ color: factionColor(slot.faction) }}
                  >
                    {factionShort(slot.faction) || "no faction"}
                  </div>
                </div>
                <div
                  className={`heading text-5xl ${
                    reached ? "text-gold" : "text-nebula-soft"
                  }`}
                >
                  {slot.vp}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {(["public", "secret", "imperial"] as EventType[]).map((t) => (
                  <button
                    key={t}
                    className="btn-nebula py-1 text-xs"
                    onClick={() => score(i, t, +1)}
                    disabled={!session.is_active}
                  >
                    +{TYPE_LABEL[t]}
                  </button>
                ))}
              </div>
              <button
                className="btn-ghost mt-2 w-full py-1 text-xs"
                onClick={() => score(i, "other", -1)}
                disabled={!session.is_active}
              >
                − Undo 1 VP
              </button>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      {session.is_active && (
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-gold" onClick={finalizeToGame}>
            🏆 Finalize → Log Game
          </button>
          <button className="btn-ghost" onClick={end}>
            End without saving
          </button>
        </div>
      )}

      {/* Event log */}
      <Section title="Event Log">
        {st.log.length === 0 ? (
          <p className="text-nebula-soft/60">No points scored yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {st.log.map((e) => (
              <li key={e.id} className="text-nebula-soft/80">
                <span className="text-nebula-soft/40">R{e.round}</span>{" "}
                <span className="text-gold">{e.slotName}</span>{" "}
                {e.points >= 0 ? `+${e.points}` : e.points}{" "}
                <span className="text-nebula-soft/50">
                  ({TYPE_LABEL[e.type]})
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
