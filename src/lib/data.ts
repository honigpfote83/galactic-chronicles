"use client";

import { getSupabase } from "./supabaseClient";
import {
  FullGame,
  Game,
  GamePlayer,
  Player,
  PublicObjective,
  ScoringEvent,
} from "./types";

// ---- Players -----------------------------------------------------------------
export async function fetchPlayers(includeInactive = false): Promise<Player[]> {
  const sb = getSupabase();
  if (!sb) return [];
  let q = sb.from("players").select("*").order("name");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Player[];
}

export async function addPlayer(name: string): Promise<Player> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data, error } = await sb
    .from("players")
    .insert({ name: name.trim() })
    .select()
    .single();
  if (error) throw error;
  return data as Player;
}

export async function setPlayerActive(id: string, active: boolean): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb.from("players").update({ is_active: active }).eq("id", id);
  if (error) throw error;
}

// ---- Games (assembled) -------------------------------------------------------
export async function fetchFullGames(): Promise<FullGame[]> {
  const sb = getSupabase();
  if (!sb) return [];

  const [games, gps, objs, events] = await Promise.all([
    sb.from("games").select("*").order("date_played", { ascending: false }),
    sb.from("game_players").select("*"),
    sb.from("public_objectives").select("*"),
    sb.from("scoring_events").select("*"),
  ]);

  if (games.error) throw games.error;

  const gpByGame = groupBy((gps.data ?? []) as GamePlayer[], (r) => r.game_id);
  const objByGame = groupBy((objs.data ?? []) as PublicObjective[], (r) => r.game_id);
  const evByGame = groupBy((events.data ?? []) as ScoringEvent[], (r) => r.game_id);

  return ((games.data ?? []) as Game[]).map((game) => ({
    game,
    players: gpByGame.get(game.id) ?? [],
    objectives: objByGame.get(game.id) ?? [],
    events: evByGame.get(game.id) ?? [],
  }));
}

export async function fetchFullGame(id: string): Promise<FullGame | null> {
  const sb = getSupabase();
  if (!sb) return null;

  const { data: game, error } = await sb.from("games").select("*").eq("id", id).single();
  if (error) throw error;
  if (!game) return null;

  const [gps, objs, events] = await Promise.all([
    sb.from("game_players").select("*").eq("game_id", id),
    sb.from("public_objectives").select("*").eq("game_id", id),
    sb.from("scoring_events").select("*").eq("game_id", id),
  ]);

  return {
    game: game as Game,
    players: (gps.data ?? []) as GamePlayer[],
    objectives: (objs.data ?? []) as PublicObjective[],
    events: (events.data ?? []) as ScoringEvent[],
  };
}

// ---- Live sessions -----------------------------------------------------------
import { LiveSession, LiveSessionState } from "./types";

export async function fetchLiveSessions(): Promise<LiveSession[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("live_sessions")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as LiveSession[];
}

export async function fetchLiveSession(id: string): Promise<LiveSession | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("live_sessions")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return (data as LiveSession) ?? null;
}

export async function createLiveSession(
  name: string,
  state: LiveSessionState
): Promise<LiveSession> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data, error } = await sb
    .from("live_sessions")
    .insert({ name, state, is_active: true })
    .select()
    .single();
  if (error) throw error;
  return data as LiveSession;
}

export async function updateLiveSessionState(
  id: string,
  state: LiveSessionState
): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb
    .from("live_sessions")
    .update({ state, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function endLiveSession(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb
    .from("live_sessions")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteLiveSession(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase is not configured.");
  const { error } = await sb.from("live_sessions").delete().eq("id", id);
  if (error) throw error;
}

function groupBy<T, K>(rows: T[], key: (r: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = m.get(k);
    if (list) list.push(r);
    else m.set(k, [r]);
  }
  return m;
}
