"use client";

import React from "react";
import { Eye, Sparkles, UserCheck, X } from "lucide-react";
import { PLAYERS, PicksMap, TEAMS_BY_ID } from "@/data/bracket2026";

type PlayerId = "jill" | "zara" | "leila" | "umair";

interface PlayerPickerModalProps {
  isOpen: boolean;
  onClose?: () => void;
  canDismiss: boolean;
  currentIdentity: PlayerId | null;
  allPlayerPicks: Record<PlayerId, PicksMap>;
  onSelectIdentity: (id: PlayerId) => void;
  onSelectCompare: () => void;
}

export function PlayerPickerModal({
  isOpen,
  onClose,
  canDismiss,
  currentIdentity,
  allPlayerPicks,
  onSelectIdentity,
  onSelectCompare,
}: PlayerPickerModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
      onClick={() => canDismiss && onClose?.()}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-6 py-6 text-white">
          {canDismiss && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Close"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            2026 NCAA Women&apos;s Volleyball
          </div>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight">
            Who&apos;s filling out a bracket?
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Pick your name so your predictions are saved to your own bracket.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          {PLAYERS.map((player) => {
            const picks = allPlayerPicks[player.id] ?? {};
            const count = Object.keys(picks).length;
            const champTeam = picks["championship"]
              ? TEAMS_BY_ID[picks["championship"]]
              : undefined;
            const isCurrent = currentIdentity === player.id;

            return (
              <button
                key={player.id}
                type="button"
                onClick={() => onSelectIdentity(player.id)}
                className={`group relative flex items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                  isCurrent
                    ? `${player.border} ${player.bgLight}`
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span
                  style={{ backgroundColor: player.color }}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-sm transition-transform group-hover:scale-105"
                >
                  {player.initial}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-extrabold text-slate-900">
                      {player.name}
                    </span>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                        <UserCheck className="h-2.5 w-2.5" />
                        You
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-slate-500">
                    {count === 0
                      ? "Ready to start (0/63)"
                      : count === 63
                      ? "Bracket complete (63/63)"
                      : `${count}/63 picks made`}
                  </div>
                  {champTeam && (
                    <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                      <img
                        src={champTeam.logoUrl}
                        alt={champTeam.name}
                        className="h-3.5 w-3.5 object-contain"
                      />
                      <span className="truncate">Champ: {champTeam.shortName}</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <span className="text-xs text-slate-500">
            You can switch anytime from the top bar.
          </span>
          <button
            type="button"
            onClick={onSelectCompare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-indigo-500" />
            Just Compare All 4
          </button>
        </div>
      </div>
    </div>
  );
}
