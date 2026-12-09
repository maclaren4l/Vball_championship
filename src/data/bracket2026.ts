export type RegionId = "lincoln" | "lexington" | "louisville" | "pittsburgh";

export interface Team {
  id: string;
  name: string;
  shortName: string;
  seed?: number; // 1-8 for seeded teams in each region
  logoUrl: string;
}

export interface Matchup {
  id: string;
  round: 1 | 2 | 3 | 4 | 5 | 6; // 1=R64, 2=R32, 3=S16, 4=E8, 5=Semis, 6=Champ
  region: RegionId | "final-four";
  slotIndex: number; // 0-based within round & region
  timeLabel: string;
  startTimeEpoch?: number; // Unix seconds when match starts (picks lock at this time)
  initialTopTeam?: Team;
  initialBottomTeam?: Team;
  nextMatchId?: string;
  nextSlot?: "top" | "bottom";
}

function parseEtEpoch2026(timeLabel: string): number | undefined {
  const match = timeLabel.match(
    /^(\d{1,2})\/(\d{1,2})\s*•\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*ET$/i
  );
  if (!match) return undefined;
  const month = match[1].padStart(2, "0");
  const day = match[2].padStart(2, "0");
  let hour = parseInt(match[3], 10);
  const minute = match[4];
  const ampm = match[5].toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  const hh = String(hour).padStart(2, "0");
  const iso = `2026-${month}-${day}T${hh}:${minute}:00-05:00`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000);
}

export interface Player {
  id: "jill" | "zara" | "leila" | "umair";
  name: string;
  initial: string;
  color: string;
  bgLight: string;
  border: string;
  text: string;
}

export const PLAYERS: Player[] = [
  {
    id: "jill",
    name: "Jill",
    initial: "J",
    color: "#E11D48",
    bgLight: "bg-rose-50",
    border: "border-rose-500",
    text: "text-rose-700",
  },
  {
    id: "zara",
    name: "Zara",
    initial: "Z",
    color: "#2563EB",
    bgLight: "bg-blue-50",
    border: "border-blue-500",
    text: "text-blue-700",
  },
  {
    id: "leila",
    name: "Leila",
    initial: "L",
    color: "#059669",
    bgLight: "bg-emerald-50",
    border: "border-emerald-500",
    text: "text-emerald-700",
  },
  {
    id: "umair",
    name: "Umair",
    initial: "U",
    color: "#D97706",
    bgLight: "bg-amber-50",
    border: "border-amber-500",
    text: "text-amber-700",
  },
];

export const REGIONS: {
  id: RegionId;
  name: string;
  topSeed: string;
  side: "left" | "right";
  quadrant: "top-left" | "bottom-left" | "top-right" | "bottom-right";
}[] = [
  {
    id: "lincoln",
    name: "Lincoln Regional",
    topSeed: "#1 Nebraska",
    side: "left",
    quadrant: "top-left",
  },
  {
    id: "lexington",
    name: "Lexington Regional",
    topSeed: "#1 Kentucky",
    side: "left",
    quadrant: "bottom-left",
  },
  {
    id: "louisville",
    name: "Louisville Regional",
    topSeed: "#1 Louisville",
    side: "right",
    quadrant: "top-right",
  },
  {
    id: "pittsburgh",
    name: "Pittsburgh Regional",
    topSeed: "#1 Pittsburgh",
    side: "right",
    quadrant: "bottom-right",
  },
];

const logo = (slug: string) =>
  `https://www.ncaa.com/sites/default/files/images/logos/schools/bgl/${slug}.svg`;

const t = (
  id: string,
  name: string,
  slug: string,
  seed?: number,
  shortName?: string
): Team => ({
  id,
  name,
  shortName: shortName ?? name,
  seed,
  logoUrl: logo(slug),
});

// Official 2026 NCAA Division I Women's Volleyball Championship 64-team field
const REGION_FIRST_ROUND: Record<
  RegionId,
  { time: string; top: Team; bottom: Team }[]
> = {
  lincoln: [
    {
      time: "12/3 • 8:00 PM ET",
      top: t("nebraska", "Nebraska", "nebraska", 1),
      bottom: t("fdu", "FDU", "fdu"),
    },
    {
      time: "12/3 • 5:30 PM ET",
      top: t("south-dakota-st", "South Dakota St.", "south-dakota-st", undefined, "S. Dakota St."),
      bottom: t("miami-fl", "Miami (FL)", "miami-fl", 8),
    },
    {
      time: "12/4 • 5:30 PM ET",
      top: t("texas", "Texas", "texas", 5),
      bottom: t("pepperdine", "Pepperdine", "pepperdine"),
    },
    {
      time: "12/4 • 8:00 PM ET",
      top: t("towson", "Towson", "towson"),
      bottom: t("tcu", "TCU", "tcu", 4),
    },
    {
      time: "12/3 • 10:00 PM ET",
      top: t("oregon", "Oregon", "oregon", 3),
      bottom: t("cal-poly", "Cal Poly", "cal-poly"),
    },
    {
      time: "12/3 • 7:00 PM ET",
      top: t("hawaii", "Hawaii", "hawaii"),
      bottom: t("missouri", "Missouri", "missouri", 6),
    },
    {
      time: "12/4 • 5:00 PM ET",
      top: t("western-ky", "Western Ky.", "western-ky", 7),
      bottom: t("yale", "Yale", "yale"),
    },
    {
      time: "12/4 • 7:30 PM ET",
      top: t("fairfield", "Fairfield", "fairfield"),
      bottom: t("penn-st", "Penn St.", "penn-st", 2),
    },
  ],
  lexington: [
    {
      time: "12/3 • 7:00 PM ET",
      top: t("kentucky", "Kentucky", "kentucky", 1),
      bottom: t("furman", "Furman", "furman"),
    },
    {
      time: "12/3 • 4:00 PM ET",
      top: t("toledo", "Toledo", "toledo"),
      bottom: t("washington", "Washington", "washington", 8),
    },
    {
      time: "12/4 • 4:30 PM ET",
      top: t("baylor", "Baylor", "baylor", 5),
      bottom: t("eastern-ky", "Eastern Ky.", "eastern-ky"),
    },
    {
      time: "12/4 • 7:00 PM ET",
      top: t("american", "American", "american"),
      bottom: t("purdue", "Purdue", "purdue", 4),
    },
    {
      time: "12/4 • 8:00 PM ET",
      top: t("vanderbilt", "Vanderbilt", "vanderbilt", 3),
      bottom: t("belmont", "Belmont", "belmont"),
    },
    {
      time: "12/4 • 5:00 PM ET",
      top: t("lipscomb", "Lipscomb", "lipscomb"),
      bottom: t("indiana", "Indiana", "indiana", 6),
    },
    {
      time: "12/3 • 5:30 PM ET",
      top: t("creighton", "Creighton", "creighton", 7),
      bottom: t("ball-st", "Ball St.", "ball-st"),
    },
    {
      time: "12/3 • 8:00 PM ET",
      top: t("new-hampshire", "New Hampshire", "new-hampshire", undefined, "N. Hampshire"),
      bottom: t("wisconsin", "Wisconsin", "wisconsin", 2),
    },
  ],
  louisville: [
    {
      time: "12/4 • 8:00 PM ET",
      top: t("smu", "SMU", "smu", 2),
      bottom: t("uiw", "UIW", "uiw"),
    },
    {
      time: "12/4 • 5:00 PM ET",
      top: t("colorado", "Colorado", "colorado"),
      bottom: t("illinois", "Illinois", "illinois", 7),
    },
    {
      time: "12/3 • 6:00 PM ET",
      top: t("ucla", "UCLA", "ucla", 6),
      bottom: t("colorado-st", "Colorado St.", "colorado-st"),
    },
    {
      time: "12/3 • 8:00 PM ET",
      top: t("san-diego", "San Diego", "san-diego"),
      bottom: t("arizona-st", "Arizona St.", "arizona-st", 3),
    },
    {
      time: "12/3 • 7:00 PM ET",
      top: t("tennessee", "Tennessee", "tennessee-w", 4),
      bottom: t("winthrop", "Winthrop", "winthrop"),
    },
    {
      time: "12/3 • 4:30 PM ET",
      top: t("wright-st", "Wright St.", "wright-st"),
      bottom: t("north-carolina", "North Carolina", "north-carolina", 5, "N. Carolina"),
    },
    {
      time: "12/3 • 4:00 PM ET",
      top: t("marquette", "Marquette", "marquette", 8),
      bottom: t("bowling-green", "Bowling Green", "bowling-green", undefined, "Bowling Grn"),
    },
    {
      time: "12/3 • 7:00 PM ET",
      top: t("southeast-mo-st", "Southeast Mo. St.", "southeast-mo-st", undefined, "SE Missouri"),
      bottom: t("louisville", "Louisville", "louisville", 1),
    },
  ],
  pittsburgh: [
    {
      time: "12/4 • 7:00 PM ET",
      top: t("florida", "Florida", "florida", 2),
      bottom: t("florida-am", "Florida A&M", "florida-am"),
    },
    {
      time: "12/4 • 4:30 PM ET",
      top: t("ga-southern", "Ga. Southern", "ga-southern"),
      bottom: t("stanford", "Stanford", "stanford", 7),
    },
    {
      time: "12/3 • 6:00 PM ET",
      top: t("texas-am", "Texas A&M", "texas-am", 6),
      bottom: t("lmu-ca", "LMU (CA)", "lmu-ca"),
    },
    {
      time: "12/3 • 9:00 PM ET",
      top: t("utah-tech", "Utah Tech", "utah-tech"),
      bottom: t("byu", "BYU", "byu", 3),
    },
    {
      time: "12/4 • 7:30 PM ET",
      top: t("kansas", "Kansas", "kansas", 4),
      bottom: t("tulsa", "Tulsa", "tulsa"),
    },
    {
      time: "12/4 • 5:00 PM ET",
      top: t("georgia", "Georgia", "georgia"),
      bottom: t("minnesota", "Minnesota", "minnesota", 5),
    },
    {
      time: "12/3 • 4:00 PM ET",
      top: t("michigan-st", "Michigan St.", "michigan-st", 8),
      bottom: t("dayton", "Dayton", "dayton"),
    },
    {
      time: "12/3 • 7:00 PM ET",
      top: t("coppin-st", "Coppin St.", "coppin-st"),
      bottom: t("pittsburgh", "Pittsburgh", "pittsburgh", 1),
    },
  ],
};

function buildMatchups(): { matchups: Matchup[]; teamsById: Record<string, Team> } {
  const matchups: Matchup[] = [];
  const teamsById: Record<string, Team> = {};

  const semiMap: Record<RegionId, { nextMatchId: string; nextSlot: "top" | "bottom" }> = {
    lincoln: { nextMatchId: "semi-left", nextSlot: "top" },
    lexington: { nextMatchId: "semi-left", nextSlot: "bottom" },
    louisville: { nextMatchId: "semi-right", nextSlot: "top" },
    pittsburgh: { nextMatchId: "semi-right", nextSlot: "bottom" },
  };

  for (const reg of REGIONS) {
    const r1Games = REGION_FIRST_ROUND[reg.id];
    r1Games.forEach((g, idx) => {
      teamsById[g.top.id] = g.top;
      teamsById[g.bottom.id] = g.bottom;
      matchups.push({
        id: `${reg.id}-r1-${idx}`,
        round: 1,
        region: reg.id,
        slotIndex: idx,
        timeLabel: g.time,
        startTimeEpoch: parseEtEpoch2026(g.time),
        initialTopTeam: g.top,
        initialBottomTeam: g.bottom,
        nextMatchId: `${reg.id}-r2-${Math.floor(idx / 2)}`,
        nextSlot: idx % 2 === 0 ? "top" : "bottom",
      });
    });

    for (let idx = 0; idx < 4; idx++) {
      matchups.push({
        id: `${reg.id}-r2-${idx}`,
        round: 2,
        region: reg.id,
        slotIndex: idx,
        timeLabel: "12/4–12/5 • 2nd Rd",
        nextMatchId: `${reg.id}-r3-${Math.floor(idx / 2)}`,
        nextSlot: idx % 2 === 0 ? "top" : "bottom",
      });
    }

    for (let idx = 0; idx < 2; idx++) {
      matchups.push({
        id: `${reg.id}-r3-${idx}`,
        round: 3,
        region: reg.id,
        slotIndex: idx,
        timeLabel: "12/10–12/11 • Sweet 16",
        nextMatchId: `${reg.id}-r4-0`,
        nextSlot: idx % 2 === 0 ? "top" : "bottom",
      });
    }

    matchups.push({
      id: `${reg.id}-r4-0`,
      round: 4,
      region: reg.id,
      slotIndex: 0,
      timeLabel: "12/12–12/13 • Elite 8",
      nextMatchId: semiMap[reg.id].nextMatchId,
      nextSlot: semiMap[reg.id].nextSlot,
    });
  }

  matchups.push({
    id: "semi-left",
    round: 5,
    region: "final-four",
    slotIndex: 0,
    timeLabel: "12/17 • Semifinal 1",
    nextMatchId: "championship",
    nextSlot: "top",
  });

  matchups.push({
    id: "semi-right",
    round: 5,
    region: "final-four",
    slotIndex: 1,
    timeLabel: "12/17 • Semifinal 2",
    nextMatchId: "championship",
    nextSlot: "bottom",
  });

  matchups.push({
    id: "championship",
    round: 6,
    region: "final-four",
    slotIndex: 0,
    timeLabel: "12/20 • 3:30 PM ET",
    startTimeEpoch: parseEtEpoch2026("12/20 • 3:30 PM ET"),
  });

  return { matchups, teamsById };
}

const built = buildMatchups();
export const ALL_MATCHUPS: Matchup[] = built.matchups;
export const TEAMS_BY_ID: Record<string, Team> = built.teamsById;
export const MATCHUPS_BY_ID: Record<string, Matchup> = Object.fromEntries(
  ALL_MATCHUPS.map((m) => [m.id, m])
);

export type PicksMap = Record<string, string>; // matchId -> teamId

export interface ResolvedMatchup {
  matchup: Matchup;
  topTeam?: Team;
  bottomTeam?: Team;
  winnerId?: string;
}

export function resolveBracket(
  picks: PicksMap,
  officialFallback?: PicksMap
): Record<string, ResolvedMatchup> {
  const resolved: Record<string, ResolvedMatchup> = {};

  for (const m of ALL_MATCHUPS) {
    resolved[m.id] = {
      matchup: m,
      topTeam: m.initialTopTeam,
      bottomTeam: m.initialBottomTeam,
      winnerId: picks[m.id],
    };
  }

  // Propagate round by round
  for (let round = 1; round <= 5; round++) {
    for (const m of ALL_MATCHUPS) {
      if (m.round !== round) continue;
      const state = resolved[m.id];
      const winnerId = picks[m.id];
      if (!winnerId) continue;

      const winnerTeam =
        state.topTeam?.id === winnerId
          ? state.topTeam
          : state.bottomTeam?.id === winnerId
          ? state.bottomTeam
          : undefined;

      if (!winnerTeam) {
        // Stale pick no longer in this matchup
        state.winnerId = undefined;
        continue;
      }

      if (m.nextMatchId && m.nextSlot) {
        const nextState = resolved[m.nextMatchId];
        if (m.nextSlot === "top") {
          nextState.topTeam = winnerTeam;
        } else {
          nextState.bottomTeam = winnerTeam;
        }
      }
    }
  }

  // Fill any unpicked (TBD) slots with official tournament teams if provided
  if (officialFallback && Object.keys(officialFallback).length > 0) {
    const officialResolved = resolveBracket(officialFallback);
    for (const m of ALL_MATCHUPS) {
      const state = resolved[m.id];
      const off = officialResolved[m.id];
      if (!state.topTeam && off?.topTeam) {
        state.topTeam = off.topTeam;
      }
      if (!state.bottomTeam && off?.bottomTeam) {
        state.bottomTeam = off.bottomTeam;
      }
    }
  }

  // Validate round 6 winner
  const champ = resolved["championship"];
  if (
    champ.winnerId &&
    champ.topTeam?.id !== champ.winnerId &&
    champ.bottomTeam?.id !== champ.winnerId
  ) {
    champ.winnerId = undefined;
  }

  return resolved;
}

export function applyPickWithCascade(
  picks: PicksMap,
  matchId: string,
  teamId: string,
  officialFallback?: PicksMap
): PicksMap {
  const next = { ...picks };
  if (next[matchId] === teamId) {
    delete next[matchId];
  } else {
    next[matchId] = teamId;
  }

  // Clean up any downstream picks that are no longer valid
  const resolved = resolveBracket(next, officialFallback);
  const cleaned: PicksMap = {};
  for (const m of ALL_MATCHUPS) {
    const r = resolved[m.id];
    if (r.winnerId) {
      cleaned[m.id] = r.winnerId;
    }
  }
  return cleaned;
}

export function isMatchupLocked(
  matchId: string,
  nowMs: number,
  liveGameTimes: Record<string, number>,
  officialResults: PicksMap,
  liveStatuses?: Record<string, string>
): boolean {
  if (officialResults[matchId]) return true;
  const status = liveStatuses?.[matchId];
  if (status && status !== "pre") return true;
  const epoch = liveGameTimes[matchId] ?? MATCHUPS_BY_ID[matchId]?.startTimeEpoch;
  if (epoch && nowMs >= epoch * 1000) return true;
  return false;
}

export function autoFillChalk(
  existingPicks: PicksMap,
  lockedIds?: Set<string>,
  officialFallback?: PicksMap
): PicksMap {
  const picks = { ...existingPicks };
  for (let round = 1; round <= 6; round++) {
    const resolved = resolveBracket(picks, officialFallback);
    for (const m of ALL_MATCHUPS) {
      if (m.round !== round) continue;
      if (picks[m.id] || lockedIds?.has(m.id)) continue;
      const r = resolved[m.id];
      if (!r.topTeam || !r.bottomTeam) continue;
      const topSeed = r.topTeam.seed ?? 99;
      const botSeed = r.bottomTeam.seed ?? 99;
      const winner = topSeed <= botSeed ? r.topTeam : r.bottomTeam;
      picks[m.id] = winner.id;
    }
  }
  return picks;
}

export const ROUND_POINTS: Record<number, number> = {
  1: 1,
  2: 1,
  3: 1,
  4: 1,
  5: 1,
  6: 1,
};

export interface RoundScore {
  points: number;
  decided: number;
  total: number;
}

export function scoreBracket(
  picks: PicksMap,
  verifiedOfficialResults: PicksMap
): {
  points: number;
  correct: number;
  decided: number;
  maxPossible: number;
  byRound: Record<number, RoundScore>;
} {
  let points = 0;
  let correct = 0;
  let decided = 0;
  let maxPossible = 0;

  const byRound: Record<number, RoundScore> = {
    1: { points: 0, decided: 0, total: 32 },
    2: { points: 0, decided: 0, total: 16 },
    3: { points: 0, decided: 0, total: 8 },
    4: { points: 0, decided: 0, total: 4 },
    5: { points: 0, decided: 0, total: 2 },
    6: { points: 0, decided: 0, total: 1 },
  };

  // Determine which teams are already eliminated in verifiedOfficialResults
  const eliminated = new Set<string>();
  const officialResolved = resolveBracket(verifiedOfficialResults);
  for (const m of ALL_MATCHUPS) {
    const r = officialResolved[m.id];
    if (r.winnerId && r.topTeam && r.bottomTeam) {
      const loserId =
        r.topTeam.id === r.winnerId ? r.bottomTeam.id : r.topTeam.id;
      eliminated.add(loserId);
    }
  }

  for (const m of ALL_MATCHUPS) {
    const pts = ROUND_POINTS[m.round] ?? 1;
    const officialWinner = verifiedOfficialResults[m.id];
    const playerPick = picks[m.id];

    if (officialWinner) {
      decided++;
      byRound[m.round].decided++;
      if (playerPick === officialWinner) {
        points += pts;
        maxPossible += pts;
        correct++;
        byRound[m.round].points += pts;
      }
    } else if (playerPick && !eliminated.has(playerPick)) {
      maxPossible += pts;
    }
  }

  return { points, correct, decided, maxPossible, byRound };
}
