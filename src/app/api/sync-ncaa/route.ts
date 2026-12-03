import { NextResponse } from "next/server";
import {
  ALL_MATCHUPS,
  PicksMap,
  TEAMS_BY_ID,
  resolveBracket,
} from "@/data/bracket2026";

const NCAA_BRACKET_API =
  "https://ncaa-api.henrygd.me/brackets/volleyball-women/d1/2026";

const SEO_ALIASES: Record<string, string> = {
  "loyola-marymount": "lmu-ca",
  "tennessee-w": "tennessee",
};

function normalizeTeamId(seoname?: string | null): string | undefined {
  if (!seoname) return undefined;
  const mapped = SEO_ALIASES[seoname] ?? seoname;
  return TEAMS_BY_ID[mapped] ? mapped : undefined;
}

interface NcaaTeam {
  isTop?: boolean;
  isWinner?: boolean;
  score?: number | string | null;
  seoname?: string | null;
}

interface NcaaGame {
  bracketPositionId?: number;
  startTimeEpoch?: number | null;
  gameState?: string | null;
  statusCodeDisplay?: string | null;
  finalMessage?: string | null;
  teams?: NcaaTeam[];
}

export interface LiveMatchMeta {
  status: string; // "pre" | "live" | "final"
  topScore?: string | number | null;
  bottomScore?: string | number | null;
  finalMessage?: string;
}

export async function GET() {
  try {
    const res = await fetch(NCAA_BRACKET_API, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `NCAA API returned ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const games: NcaaGame[] = data?.championships?.[0]?.games ?? [];

    const officialResults: PicksMap = {};
    const gameTimes: Record<string, number> = {};
    const liveMeta: Record<string, LiveMatchMeta> = {};

    // Process round by round so resolved matchups match downstream rounds cleanly
    for (let round = 1; round <= 6; round++) {
      const resolved = resolveBracket(officialResults);
      const roundNcaaGames = games.filter(
        (g) => Math.floor((g.bracketPositionId ?? 0) / 100) === round
      );
      const roundMatchups = ALL_MATCHUPS.filter((m) => m.round === round);

      for (const ncaaGame of roundNcaaGames) {
        const teamIds = (ncaaGame.teams ?? [])
          .map((t) => normalizeTeamId(t.seoname))
          .filter((id): id is string => Boolean(id));

        if (teamIds.length === 0) continue;

        const matched = roundMatchups.find((m) => {
          const r = resolved[m.id];
          const topId = r.topTeam?.id;
          const botId = r.bottomTeam?.id;
          return teamIds.some((tid) => tid === topId || tid === botId);
        });

        if (!matched) continue;

        if (ncaaGame.startTimeEpoch) {
          gameTimes[matched.id] = ncaaGame.startTimeEpoch;
        }

        const status =
          ncaaGame.statusCodeDisplay?.toLowerCase() ??
          (ncaaGame.gameState === "F"
            ? "final"
            : ncaaGame.gameState === "I"
            ? "live"
            : "pre");

        const r = resolved[matched.id];
        const topNcaa = ncaaGame.teams?.find(
          (t) => normalizeTeamId(t.seoname) === r.topTeam?.id
        );
        const botNcaa = ncaaGame.teams?.find(
          (t) => normalizeTeamId(t.seoname) === r.bottomTeam?.id
        );

        liveMeta[matched.id] = {
          status,
          topScore: topNcaa?.score ?? null,
          bottomScore: botNcaa?.score ?? null,
          finalMessage: ncaaGame.finalMessage ?? undefined,
        };

        const winnerTeam = ncaaGame.teams?.find((t) => t.isWinner);
        const winnerId = normalizeTeamId(winnerTeam?.seoname);
        if (winnerId && (status === "final" || ncaaGame.gameState === "F")) {
          officialResults[matched.id] = winnerId;
        }
      }
    }

    return NextResponse.json({
      officialResults,
      gameTimes,
      liveMeta,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to sync NCAA scores", detail: String(err) },
      { status: 500 }
    );
  }
}
