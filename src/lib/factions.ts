// All 26 factions available across TI4 base game, Prophecy of Kings, and the
// Discordant Stars community expansion (Bentor / Florzen / Zelian).
// `color` is used to give each faction/player a consistent hue on maps & charts.

export interface Faction {
  name: string;
  slug: string;
  color: string;
  expansion: "Base" | "PoK" | "Discordant Stars";
}

export const FACTIONS: Faction[] = [
  { name: "The Emirates of Hacan", slug: "hacan", color: "#e8b923", expansion: "Base" },
  { name: "The Federation of Sol", slug: "sol", color: "#3b82f6", expansion: "Base" },
  { name: "The Xxcha Kingdom", slug: "xxcha", color: "#2dd4bf", expansion: "Base" },
  { name: "The Barony of Letnev", slug: "letnev", color: "#dc2626", expansion: "Base" },
  { name: "The Universities of Jol-Nar", slug: "jolnar", color: "#60a5fa", expansion: "Base" },
  { name: "Sardakk N'orr", slug: "norr", color: "#b91c1c", expansion: "Base" },
  { name: "The Mentak Coalition", slug: "mentak", color: "#f59e0b", expansion: "Base" },
  { name: "The Yssaril Tribes", slug: "yssaril", color: "#65a30d", expansion: "Base" },
  { name: "The L1Z1X Mindnet", slug: "l1z1x", color: "#475569", expansion: "Base" },
  { name: "The Naalu Collective", slug: "naalu", color: "#a3e635", expansion: "Base" },
  { name: "The Clan of Saar", slug: "saar", color: "#ca8a04", expansion: "Base" },
  { name: "The Embers of Muaat", slug: "muaat", color: "#ea580c", expansion: "Base" },
  { name: "The Ghosts of Creuss", slug: "creuss", color: "#22d3ee", expansion: "Base" },
  { name: "The Nekro Virus", slug: "nekro", color: "#991b1b", expansion: "Base" },
  { name: "The Winnu", slug: "winnu", color: "#fbbf24", expansion: "Base" },
  { name: "The Titans of Ul", slug: "titans", color: "#818cf8", expansion: "PoK" },
  { name: "The Arborec", slug: "arborec", color: "#16a34a", expansion: "PoK" },
  { name: "The Mahact Gene-Sorcerers", slug: "mahact", color: "#facc15", expansion: "PoK" },
  { name: "The Naaz-Rokha Alliance", slug: "naazrokha", color: "#34d399", expansion: "PoK" },
  { name: "The Argent Flight", slug: "argent", color: "#fb923c", expansion: "PoK" },
  { name: "The Empyrean", slug: "empyrean", color: "#c084fc", expansion: "PoK" },
  { name: "The Vuil'Raith Cabal", slug: "vuilraith", color: "#7f1d1d", expansion: "PoK" },
  { name: "The Nomad", slug: "nomad", color: "#2dd4bf", expansion: "PoK" },
  { name: "The Bentor Conclave", slug: "bentor", color: "#fcd34d", expansion: "Discordant Stars" },
  { name: "The Florzen Harmonies", slug: "florzen", color: "#f472b6", expansion: "Discordant Stars" },
  { name: "The Zelian Purifier", slug: "zelian", color: "#fda4af", expansion: "Discordant Stars" },
];

export const FACTION_NAMES = FACTIONS.map((f) => f.name);

const byName = new Map(FACTIONS.map((f) => [f.name, f]));

export function factionColor(name: string | null | undefined): string {
  if (!name) return "#8a4fff";
  return byName.get(name)?.color ?? "#8a4fff";
}

export function factionShort(name: string): string {
  // Strip leading "The " and trailing descriptors for compact labels.
  return name.replace(/^The /, "");
}
