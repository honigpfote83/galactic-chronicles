// TypeScript types mirroring the Supabase schema (schema.sql).

export type EventType = "public" | "secret" | "imperial" | "other";

export interface Player {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface Game {
  id: string;
  date_played: string;
  vp_target: number;
  uses_pok: boolean;
  uses_codex: boolean;
  duration_hours: number | null;
  winner_player_id: string | null;
  session_notes: string | null;
  map_data: Record<string, string>;
  created_at: string;
}

export interface GamePlayer {
  id: string;
  game_id: string;
  player_id: string;
  faction: string;
  seat_position: number;
  final_vp: number;
}

export interface PublicObjective {
  id: string;
  game_id: string;
  round_number: number;
  name: string;
  stage: number;
}

export interface ScoringEvent {
  id: string;
  game_id: string;
  round_number: number;
  player_id: string;
  event_type: EventType;
  points: number;
  public_objective_id: string | null;
  note: string | null;
}

export interface LiveSession {
  id: string;
  name: string | null;
  state: LiveSessionState;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ---- Live tracker in-memory shape (stored as jsonb in live_sessions.state) ----
export interface LivePlayerSlot {
  playerId: string | null; // null = ad-hoc / guest name only
  name: string;
  faction: string;
  vp: number;
}

export interface LiveEvent {
  id: string;
  slotName: string;
  type: EventType;
  points: number;
  round: number;
  at: string;
}

export interface LiveSessionState {
  vpTarget: number;
  round: number;
  slots: LivePlayerSlot[];
  log: LiveEvent[];
}

// ---- Aggregated view rows used across stats pages ----
export interface FullGame {
  game: Game;
  players: GamePlayer[];
  objectives: PublicObjective[];
  events: ScoringEvent[];
}
