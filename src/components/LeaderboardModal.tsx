"use client";

import React from "react";
import { Trophy, X } from "lucide-react";
import {
  PLAYERS,
  PicksMap,
  TEAMS_BY_ID,
  scoreBracket,
} from "@/data/bracket2026";

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  allPlayerPicks: Record<"jill" | "zara" | "leila" | "umair", PicksMap>;
  officialResults: PicksMap;
  onSelectPlayer: (playerId: "jill" | "zara" | "leila" | "umair") => void;
}

export function LeaderboardModal({
  isOpen,
  onClose,
  allPlayerPicks,
  officialResults,
  onSelectPlayer,
}: LeaderboardModalProps) {
  if (!isOpen) return null;

  const rows = PLAYERS.map((player) => {
    const picks = allPlayerPicks[player.id] ?? {};
    const stats = scoreBracket(picks, officialResults);
    const totalPicked = Object.keys(picks).length;
    const champTeam = picks["championship"]
      ? TEAMS_BY_ID[picks["championship"]]
      : undefined;
    const finalFour = [
      picks["lincoln-r4-0"],
      picks["lexington-r4-0"],
      picks["louisville-r4-0"],
      picks["pittsburgh-r4-0"],
    ]
      .map((id) => (id ? TEAMS_BY_ID[id]?.shortName : undefined))
      .filter(Boolean);

    return {
      player,
      stats,
      totalPicked,
      champTeam,
      finalFour,
    };
  }).sort((a, b) => {
    if (b.stats.points !== a.stats.points) {
      return b.stats.points - a.stats.points;
    }
    return b.stats.maxPossible - a.stats.maxPossible;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Family Leaderboard
              </h2>
              <p className="text-xs text-slate-500">
                Scoring: 10 • 20 • 40 • 80 • 160 • 320 pts per round
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 p-4">
          {rows.map((row, idx) => (
            <div
              key={row.player.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-5 text-center text-sm font-bold text-slate-400">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPlayer(row.player.id);
                    onClose();
                  }}
                  className="flex items-center gap-2.5 text-left hover:opacity-80 cursor-pointer"
                >
                  <span
                    style={{ backgroundColor: row.player.color }}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white shadow-xs"
                  >
                    {row.player.initial}
                  </span>
                  <div>
                    <div className="font-semibold text-slate-900">
                      {row.player.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {row.totalPicked}/63 picks •{" "}
                      {row.finalFour.length > 0
                        ? `F4: ${row.finalFour.join(", ")}`
                        : "No Final Four yet"}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 pl-8 sm:pl-0">
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-400">
                    Champion
                  </div>
                  <div className="flex items-center justify-end gap-1 text-xs font-semibold text-slate-800">
                    {row.champTeam ? (
                      <>
                        <img
                          src={row.champTeam.logoUrl}
                          alt={row.champTeam.name}
                          className="h-4 w-4 object-contain"
                        />
                        <span>{row.champTeam.shortName}</span>
                      </>
                    ) : (
                      <span className="italic text-slate-300">Not picked</span>
                    )}
                  </div>
                </div>

                <div className="min-w-[82px] rounded-xl bg-slate-50 px-3 py-1.5 text-right">
                  <div className="text-sm font-bold tabular-nums text-slate-900">
                    {row.stats.points} pts
                  </div>
                  <div className="text-[10px] tabular-nums text-slate-500">
                    Max: {row.stats.maxPossible}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
