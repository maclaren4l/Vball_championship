"use client";

import React, { useState } from "react";
import { Check, Lock, X } from "lucide-react";
import {
  PLAYERS,
  PicksMap,
  ResolvedMatchup,
  Team,
} from "@/data/bracket2026";
import type { LiveMatchMeta } from "@/app/api/sync-ncaa/route";

export const CARD_WIDTH = 204;
export const CARD_HEIGHT = 74;

interface MatchupCardProps {
  resolved: ResolvedMatchup;
  activePlayerId: "jill" | "zara" | "leila" | "umair" | "compare" | "official";
  allPlayerPicks: Record<"jill" | "zara" | "leila" | "umair", PicksMap>;
  officialResults: PicksMap;
  onPick: (matchId: string, teamId: string) => void;
  isLocked?: boolean;
  liveMeta?: LiveMatchMeta;
  side?: "left" | "right" | "center";
  isChampionship?: boolean;
}

function TeamLogo({ team }: { team: Team }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-700">
        {team.shortName.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={team.logoUrl}
      alt={team.name}
      className="h-4 w-4 shrink-0 object-contain"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function MatchupCard({
  resolved,
  activePlayerId,
  allPlayerPicks,
  officialResults,
  onPick,
  isLocked = false,
  liveMeta,
  isChampionship = false,
}: MatchupCardProps) {
  const { matchup, topTeam, bottomTeam, winnerId } = resolved;
  const officialWinner = officialResults[matchup.id];
  const canEdit =
    activePlayerId !== "compare" &&
    (activePlayerId === "official" || !isLocked);

  const renderTeamRow = (team: Team | undefined, position: "top" | "bottom") => {
    const isPicked = Boolean(team && winnerId === team.id);
    const isOfficialWinner = Boolean(team && officialWinner === team.id);
    const isEliminatedInMatch = Boolean(
      team && officialWinner && officialWinner !== team.id
    );

    // Which family members picked this team to win this matchup?
    const pickedBy = team
      ? PLAYERS.filter((p) => allPlayerPicks[p.id]?.[matchup.id] === team.id)
      : [];

    const activePlayerObj = PLAYERS.find((p) => p.id === activePlayerId);

    return (
      <button
        type="button"
        disabled={!team || !canEdit}
        onClick={(e) => {
          e.stopPropagation();
          if (team && canEdit) {
            onPick(matchup.id, team.id);
          }
        }}
        className={`group flex h-[29px] w-full items-center justify-between gap-1.5 px-2 text-left transition-colors ${
          position === "top" ? "border-b border-slate-100" : ""
        } ${
          team && canEdit
            ? "cursor-pointer hover:bg-slate-50"
            : "cursor-default"
        } ${
          isPicked && activePlayerId === "official"
            ? "bg-emerald-50/90 font-semibold text-emerald-950"
            : isPicked && activePlayerObj
            ? `${activePlayerObj.bgLight} font-semibold text-slate-900`
            : isOfficialWinner
            ? "bg-emerald-50/60 font-semibold text-slate-900"
            : ""
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {team ? (
            <>
              <span className="w-3.5 shrink-0 text-right text-[10px] font-semibold tabular-nums text-slate-400">
                {team.seed ?? ""}
              </span>
              <TeamLogo team={team} />
              <span
                className={`truncate text-[11.5px] leading-none ${
                  isEliminatedInMatch
                    ? "text-slate-400 line-through"
                    : "text-slate-800"
                }`}
                title={team.name}
              >
                {team.shortName}
              </span>
            </>
          ) : (
            <span className="pl-1 text-[10.5px] italic text-slate-300">
              TBD
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {liveMeta &&
            (position === "top"
              ? liveMeta.topScore != null
              : liveMeta.bottomScore != null) && (
              <span className="text-[10px] font-bold tabular-nums text-slate-600">
                {position === "top" ? liveMeta.topScore : liveMeta.bottomScore}
              </span>
            )}
          {/* Official result icon */}
          {officialWinner && team && isPicked && activePlayerId !== "official" && (
            isOfficialWinner ? (
              <Check className="h-3 w-3 text-emerald-600" strokeWidth={3} />
            ) : (
              <X className="h-3 w-3 text-rose-500" strokeWidth={3} />
            )
          )}

          {/* 4-player mini badges */}
          {pickedBy.map((p) => (
            <span
              key={p.id}
              title={`${p.name} picked ${team?.name}`}
              style={{ backgroundColor: p.color }}
              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8.5px] font-bold leading-none text-white shadow-xs"
            >
              {p.initial}
            </span>
          ))}
        </div>
      </button>
    );
  };

  return (
    <div
      style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      className={`overflow-hidden rounded-lg border bg-white shadow-xs transition-shadow ${
        isChampionship
          ? "border-amber-400 ring-2 ring-amber-200/70 shadow-md"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex h-[16px] items-center justify-between bg-slate-50/90 px-2 text-[9px] font-medium text-slate-400 border-b border-slate-100">
        <span className="truncate">{matchup.timeLabel}</span>
        <div className="flex items-center gap-1 shrink-0">
          {isLocked && !officialWinner && (
            <span
              className="inline-flex items-center gap-0.5 text-[8px] font-semibold text-slate-400"
              title="Picks locked at match start time"
            >
              <Lock className="h-2.5 w-2.5" />
            </span>
          )}
          {liveMeta?.status === "live" && (
            <span className="rounded bg-rose-100 px-1 text-[8px] font-bold uppercase text-rose-700 animate-pulse">
              Live
            </span>
          )}
          {officialWinner && (
            <span className="rounded bg-emerald-100 px-1 text-[8px] font-bold uppercase text-emerald-700">
              Final
            </span>
          )}
        </div>
      </div>
      {renderTeamRow(topTeam, "top")}
      {renderTeamRow(bottomTeam, "bottom")}
    </div>
  );
}
