// Shared types + helpers for the multi-step game logging wizard, and the
// transactional-style save into Supabase.

import { getSupabase } from "./supabaseClient";
import { EventType } from "./types";

export interface ParticipantDraft {
  player_id: string;
  faction: string;
  seat_position: number;
}

export interface PublicObjectiveDraft {
  tempId: string;
  name: string;
  stage: number; // 1 | 2
  scoredBy: string[]; // player_ids
}

export interface SecretDraft {
  tempId: string;
  player_id: string;
  note: string;
}

export interface ImperialDraft {
  tempId: string;
  player_id: string;
  points: number;
}

export interface RoundDraft {
  round_number: number;
  publicObjectives: PublicObjectiveDraft[];
  secrets: SecretDraft[];
  imperials: ImperialDraft[];
}

export interface WizardState {
  date_played: string;
  vp_target: number;
  uses_pok: boolean;
  uses_codex: boolean;
  duration_hours: string;
  participants: ParticipantDraft[];
  map_data: Record<string, string>;
  rounds: RoundDraft[];
  winner_player_id: string | null;
  session_notes: string;
  finalVp: Record<string, number>;
}

export function emptyRound(n: number): RoundDraft {
  return { round_number: n, publicObjectives: [], secrets: [], imperials: [] };
}

export function initialWizardState(): WizardState {
  return {
    date_played: new Date().toISOString().slice(0, 10),
    vp_target: 10,
    uses_pok: true,
    uses_codex: false,
    duration_hours: "",
    participants: [],
    map_data: {},
    rounds: [emptyRound(1)],
    winner_player_id: null,
    session_notes: "",
    finalVp: {},
  };
}

/** Running VP totals computed from all rounds (1 VP per objective/secret). */
export function runningVp(state: WizardState): Record<string, number> {
  const totals: Record<string, number> = {};
  state.participants.forEach((p) => (totals[p.player_id] = 0));
  for (const round of state.rounds) {
    for (const obj of round.publicObjectives) {
      for (const pid of obj.scoredBy) totals[pid] = (totals[pid] ?? 0) + 1;
    }
    for (const sec of round.secrets) {
      totals[sec.player_id] = (totals[sec.player_id] ?? 0) + 1;
    }
    for (const imp of round.imperials) {
      totals[imp.player_id] = (totals[imp.player_id] ?? 0) + (imp.points || 1);
    }
  }
  return totals;
}

export function leaderId(totals: Record<string, number>): string | null {
  let best: string | null = null;
  let bestVp = -Infinity;
  for (const [pid, vp] of Object.entries(totals)) {
    if (vp > bestVp) {
      bestVp = vp;
      best = pid;
    }
  }
  return best;
}

let counter = 0;
export function tempId(): string {
  counter += 1;
  return `t${Date.now()}_${counter}`;
}

/**
 * Persist a fully-entered game. Inserts the game, its players, public objectives,
 * and every scoring event. (Supabase free tier has no client transactions, so we
 * insert in order; map_data and final VP make the record self-consistent.)
 */
export async function saveGame(state: WizardState): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");

  const { data: game, error: gErr } = await sb
    .from("games")
    .insert({
      date_played: state.date_played,
      vp_target: state.vp_target,
      uses_pok: state.uses_pok,
      uses_codex: state.uses_codex,
      duration_hours: state.duration_hours ? Number(state.duration_hours) : null,
      winner_player_id: state.winner_player_id,
      session_notes: state.session_notes || null,
      map_data: state.map_data,
    })
    .select()
    .single();
  if (gErr) throw gErr;
  const gameId = game.id as string;

  // Participants
  const gpRows = state.participants.map((p) => ({
    game_id: gameId,
    player_id: p.player_id,
    faction: p.faction,
    seat_position: p.seat_position,
    final_vp: state.finalVp[p.player_id] ?? 0,
  }));
  if (gpRows.length) {
    const { error } = await sb.from("game_players").insert(gpRows);
    if (error) throw error;
  }

  // Public objectives — insert and keep the new ids per tempId.
  const objTempToId = new Map<string, string>();
  const objRows: { tempId: string; row: any }[] = [];
  for (const round of state.rounds) {
    for (const obj of round.publicObjectives) {
      if (!obj.name.trim()) continue;
      objRows.push({
        tempId: obj.tempId,
        row: {
          game_id: gameId,
          round_number: round.round_number,
          name: obj.name.trim(),
          stage: obj.stage,
        },
      });
    }
  }
  if (objRows.length) {
    const { data, error } = await sb
      .from("public_objectives")
      .insert(objRows.map((o) => o.row))
      .select();
    if (error) throw error;
    (data ?? []).forEach((row: any, i: number) => {
      objTempToId.set(objRows[i].tempId, row.id);
    });
  }

  // Scoring events
  const events: any[] = [];
  for (const round of state.rounds) {
    for (const obj of round.publicObjectives) {
      const objId = objTempToId.get(obj.tempId) ?? null;
      for (const pid of obj.scoredBy) {
        events.push({
          game_id: gameId,
          round_number: round.round_number,
          player_id: pid,
          event_type: "public" as EventType,
          points: 1,
          public_objective_id: objId,
          note: obj.name.trim() || null,
        });
      }
    }
    for (const sec of round.secrets) {
      events.push({
        game_id: gameId,
        round_number: round.round_number,
        player_id: sec.player_id,
        event_type: "secret" as EventType,
        points: 1,
        public_objective_id: null,
        note: sec.note || "secret objective",
      });
    }
    for (const imp of round.imperials) {
      events.push({
        game_id: gameId,
        round_number: round.round_number,
        player_id: imp.player_id,
        event_type: "imperial" as EventType,
        points: imp.points || 1,
        public_objective_id: null,
        note: "imperial",
      });
    }
  }
  if (events.length) {
    const { error } = await sb.from("scoring_events").insert(events);
    if (error) throw error;
  }

  return gameId;
}
