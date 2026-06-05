// Pure statistics computations over assembled FullGame[] data. No I/O here.

import { FullGame, Player } from "./types";

export interface Standing {
  playerId: string;
  vp: number;
  position: number; // 1 = winner
  faction: string;
}

/** Final standings for a game, winner forced to position 1, then VP desc. */
export function standings(fg: FullGame): Standing[] {
  const rows = fg.players.map((gp) => ({
    playerId: gp.player_id,
    vp: gp.final_vp,
    faction: gp.faction,
    position: 0,
  }));
  rows.sort((a, b) => b.vp - a.vp);
  // Force the recorded winner to the top if one is set.
  if (fg.game.winner_player_id) {
    const idx = rows.findIndex((r) => r.playerId === fg.game.winner_player_id);
    if (idx > 0) {
      const [w] = rows.splice(idx, 1);
      rows.unshift(w);
    }
  }
  rows.forEach((r, i) => (r.position = i + 1));
  return rows;
}

export function winnerId(fg: FullGame): string | null {
  if (fg.game.winner_player_id) return fg.game.winner_player_id;
  const s = standings(fg);
  return s.length ? s[0].playerId : null;
}

// ---- Overview ----------------------------------------------------------------
export interface OverviewTotals {
  totalGames: number;
  totalHours: number;
  avgDuration: number;
}

export function overviewTotals(games: FullGame[]): OverviewTotals {
  const totalGames = games.length;
  const durations = games
    .map((g) => g.game.duration_hours)
    .filter((d): d is number => typeof d === "number");
  const totalHours = durations.reduce((a, b) => a + b, 0);
  return {
    totalGames,
    totalHours,
    avgDuration: durations.length ? totalHours / durations.length : 0,
  };
}

// ---- Leaderboard -------------------------------------------------------------
export interface LeaderRow {
  player: Player;
  games: number;
  wins: number;
  winRate: number;
  avgVp: number;
  avgPosition: number;
}

export function leaderboard(games: FullGame[], players: Player[]): LeaderRow[] {
  const rows: LeaderRow[] = players.map((player) => {
    let g = 0;
    let wins = 0;
    let vpSum = 0;
    let posSum = 0;
    for (const fg of games) {
      const s = standings(fg).find((x) => x.playerId === player.id);
      if (!s) continue;
      g += 1;
      vpSum += s.vp;
      posSum += s.position;
      if (winnerId(fg) === player.id) wins += 1;
    }
    return {
      player,
      games: g,
      wins,
      winRate: g ? wins / g : 0,
      avgVp: g ? vpSum / g : 0,
      avgPosition: g ? posSum / g : 0,
    };
  });
  return rows
    .filter((r) => r.games > 0)
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || b.avgVp - a.avgVp);
}

// ---- Factions ----------------------------------------------------------------
export interface FactionRow {
  faction: string;
  plays: number;
  wins: number;
  winRate: number;
}

export function factionStats(games: FullGame[]): FactionRow[] {
  const map = new Map<string, { plays: number; wins: number }>();
  for (const fg of games) {
    const w = winnerId(fg);
    for (const gp of fg.players) {
      const rec = map.get(gp.faction) ?? { plays: 0, wins: 0 };
      rec.plays += 1;
      if (gp.player_id === w) rec.wins += 1;
      map.set(gp.faction, rec);
    }
  }
  return [...map.entries()]
    .map(([faction, r]) => ({
      faction,
      plays: r.plays,
      wins: r.wins,
      winRate: r.plays ? r.wins / r.plays : 0,
    }))
    .sort((a, b) => b.plays - a.plays);
}

// ---- Per-player profile ------------------------------------------------------
export interface FactionHistoryRow {
  faction: string;
  plays: number;
  wins: number;
  bestVp: number;
}

export interface ProfileGameRow {
  game: FullGame;
  date: string;
  faction: string;
  vp: number;
  position: number;
  won: boolean;
}

export interface PlayerProfile {
  player: Player;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  avgVp: number;
  participationRate: number;
  galaxyBrain: number; // # secret objectives scored
  factionHistory: FactionHistoryRow[];
  bestFaction: FactionHistoryRow | null;
  biggestWin: ProfileGameRow | null;
  closestWin: ProfileGameRow | null;
  bestLoss: ProfileGameRow | null; // most VP in a losing game
  timeline: ProfileGameRow[]; // chronological (oldest first)
  headToHead: HeadToHead[];
}

export interface HeadToHead {
  opponent: Player;
  shared: number; // games both played
  winsAgainst: number; // games this player beat opponent (won while opp present, OR finished above)
}

export function playerProfile(
  games: FullGame[],
  players: Player[],
  playerId: string
): PlayerProfile | null {
  const player = players.find((p) => p.id === playerId);
  if (!player) return null;

  const rows: ProfileGameRow[] = [];
  const factionMap = new Map<string, FactionHistoryRow>();
  let galaxyBrain = 0;
  const h2h = new Map<string, HeadToHead>();

  for (const fg of games) {
    const s = standings(fg);
    const mine = s.find((x) => x.playerId === playerId);
    if (!mine) continue;

    const won = winnerId(fg) === playerId;
    const row: ProfileGameRow = {
      game: fg,
      date: fg.game.date_played,
      faction: mine.faction,
      vp: mine.vp,
      position: mine.position,
      won,
    };
    rows.push(row);

    const fh = factionMap.get(mine.faction) ?? {
      faction: mine.faction,
      plays: 0,
      wins: 0,
      bestVp: 0,
    };
    fh.plays += 1;
    if (won) fh.wins += 1;
    fh.bestVp = Math.max(fh.bestVp, mine.vp);
    factionMap.set(mine.faction, fh);

    galaxyBrain += fg.events.filter(
      (e) => e.player_id === playerId && e.event_type === "secret"
    ).length;

    // Head-to-head: compare finishing position vs each co-player.
    for (const opp of s) {
      if (opp.playerId === playerId) continue;
      const rec = h2h.get(opp.playerId) ?? {
        opponent: players.find((p) => p.id === opp.playerId)!,
        shared: 0,
        winsAgainst: 0,
      };
      if (rec.opponent) {
        rec.shared += 1;
        if (mine.position < opp.position) rec.winsAgainst += 1;
        h2h.set(opp.playerId, rec);
      }
    }
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));

  const gamesPlayed = rows.length;
  const wins = rows.filter((r) => r.won).length;
  const avgVp = gamesPlayed ? rows.reduce((a, r) => a + r.vp, 0) / gamesPlayed : 0;

  const wonRows = rows.filter((r) => r.won);
  const lostRows = rows.filter((r) => !r.won);

  const biggestWin = maxBy(wonRows, (r) => r.vp);
  // Closest win = smallest VP gap to the runner-up in that game.
  const closestWin = minBy(wonRows, (r) => winMargin(r));
  const bestLoss = maxBy(lostRows, (r) => r.vp);

  const factionHistory = [...factionMap.values()].sort(
    (a, b) => b.plays - a.plays || b.wins - a.wins
  );
  const bestFaction =
    [...factionMap.values()].sort(
      (a, b) => b.wins - a.wins || b.bestVp - a.bestVp
    )[0] ?? null;

  return {
    player,
    gamesPlayed,
    wins,
    winRate: gamesPlayed ? wins / gamesPlayed : 0,
    avgVp,
    participationRate: games.length ? gamesPlayed / games.length : 0,
    galaxyBrain,
    factionHistory,
    bestFaction,
    biggestWin,
    closestWin,
    bestLoss,
    timeline: rows,
    headToHead: [...h2h.values()].sort((a, b) => b.shared - a.shared),
  };
}

function winMargin(row: ProfileGameRow): number {
  const s = standings(row.game);
  if (s.length < 2) return row.vp;
  const winner = s[0];
  const runnerUp = s[1];
  return winner.vp - runnerUp.vp;
}

// ---- VP progression (per-game chart) -----------------------------------------
export interface ProgressionPoint {
  round: number;
  [playerName: string]: number;
}

export function vpProgression(
  fg: FullGame,
  players: Player[]
): { data: ProgressionPoint[]; names: { id: string; name: string }[] } {
  const nameById = new Map(players.map((p) => [p.id, p.name]));
  const participants = fg.players.map((gp) => ({
    id: gp.player_id,
    name: nameById.get(gp.player_id) ?? "Unknown",
  }));

  const maxRound = Math.max(
    1,
    ...fg.events.map((e) => e.round_number),
    ...fg.objectives.map((o) => o.round_number)
  );

  const running = new Map<string, number>();
  participants.forEach((p) => running.set(p.id, 0));

  const data: ProgressionPoint[] = [];
  // Round 0 baseline so lines start at zero.
  const base: ProgressionPoint = { round: 0 };
  participants.forEach((p) => (base[p.name] = 0));
  data.push(base);

  for (let r = 1; r <= maxRound; r++) {
    for (const e of fg.events.filter((ev) => ev.round_number === r)) {
      running.set(e.player_id, (running.get(e.player_id) ?? 0) + e.points);
    }
    const point: ProgressionPoint = { round: r };
    participants.forEach((p) => (point[p.name] = running.get(p.id) ?? 0));
    data.push(point);
  }
  return { data, names: participants };
}

// ---- Fun / flavour stats -----------------------------------------------------
export interface FlavourStats {
  diplomat: { player: Player; games: number } | null; // most games, zero wins
  kingmaker: { player: Player; seconds: number } | null; // most 2nd places
  loyalty: { player: Player; faction: string; times: number } | null;
  longestByHours: FullGame | null;
  longestByRounds: { game: FullGame; rounds: number } | null;
}

export function flavourStats(games: FullGame[], players: Player[]): FlavourStats {
  const winsByPlayer = new Map<string, number>();
  const gamesByPlayer = new Map<string, number>();
  const secondsByPlayer = new Map<string, number>();
  const loyaltyByPlayer = new Map<string, Map<string, number>>();

  for (const fg of games) {
    const s = standings(fg);
    const w = winnerId(fg);
    for (const row of s) {
      gamesByPlayer.set(row.playerId, (gamesByPlayer.get(row.playerId) ?? 0) + 1);
      if (row.playerId === w)
        winsByPlayer.set(row.playerId, (winsByPlayer.get(row.playerId) ?? 0) + 1);
      if (row.position === 2)
        secondsByPlayer.set(
          row.playerId,
          (secondsByPlayer.get(row.playerId) ?? 0) + 1
        );
      const fmap = loyaltyByPlayer.get(row.playerId) ?? new Map<string, number>();
      fmap.set(row.faction, (fmap.get(row.faction) ?? 0) + 1);
      loyaltyByPlayer.set(row.playerId, fmap);
    }
  }

  const byId = (id: string) => players.find((p) => p.id === id)!;

  // Diplomat: most games with zero wins.
  let diplomat: FlavourStats["diplomat"] = null;
  for (const [id, g] of gamesByPlayer) {
    if ((winsByPlayer.get(id) ?? 0) === 0 && byId(id)) {
      if (!diplomat || g > diplomat.games) diplomat = { player: byId(id), games: g };
    }
  }

  // Kingmaker: most 2nd places.
  let kingmaker: FlavourStats["kingmaker"] = null;
  for (const [id, n] of secondsByPlayer) {
    if (byId(id) && (!kingmaker || n > kingmaker.seconds))
      kingmaker = { player: byId(id), seconds: n };
  }

  // Faction loyalty: highest single-faction repeat count.
  let loyalty: FlavourStats["loyalty"] = null;
  for (const [id, fmap] of loyaltyByPlayer) {
    for (const [faction, times] of fmap) {
      if (byId(id) && (!loyalty || times > loyalty.times))
        loyalty = { player: byId(id), faction, times };
    }
  }

  const longestByHours =
    maxBy(games, (g) => g.game.duration_hours ?? -1) ?? null;

  let longestByRounds: FlavourStats["longestByRounds"] = null;
  for (const fg of games) {
    const rounds = Math.max(
      0,
      ...fg.events.map((e) => e.round_number),
      ...fg.objectives.map((o) => o.round_number)
    );
    if (!longestByRounds || rounds > longestByRounds.rounds)
      longestByRounds = { game: fg, rounds };
  }

  return { diplomat, kingmaker, loyalty, longestByHours, longestByRounds };
}

// ---- tiny helpers ------------------------------------------------------------
function maxBy<T>(arr: T[], f: (t: T) => number): T | null {
  if (!arr.length) return null;
  return arr.reduce((best, cur) => (f(cur) > f(best) ? cur : best));
}
function minBy<T>(arr: T[], f: (t: T) => number): T | null {
  if (!arr.length) return null;
  return arr.reduce((best, cur) => (f(cur) < f(best) ? cur : best));
}
