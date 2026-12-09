"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Wand2,
} from "lucide-react";
import {
  ALL_MATCHUPS,
  PLAYERS,
  PicksMap,
  applyPickWithCascade,
  autoFillChalk,
  isMatchupLocked,
  resolveBracket,
  scoreBracket,
} from "@/data/bracket2026";
import { BracketCanvas } from "@/components/BracketCanvas";
import { LeaderboardModal } from "@/components/LeaderboardModal";
import { PlayerPickerModal } from "@/components/PlayerPickerModal";
import type { LiveMatchMeta } from "@/app/api/sync-ncaa/route";

type ActiveMode = "jill" | "zara" | "leila" | "umair" | "compare" | "official";
type PlayerId = "jill" | "zara" | "leila" | "umair";

const LOCAL_STORAGE_KEY = "ncaa-vb-2026-family-v1";
const IDENTITY_STORAGE_KEY = "ncaa-vb-2026-my-identity";

const EMPTY_PLAYERS: Record<PlayerId, PicksMap> = {
  jill: {},
  zara: {},
  leila: {},
  umair: {},
};

export default function HomePage() {
  const [activeMode, setActiveMode] = useState<ActiveMode>("jill");
  const [myIdentity, setMyIdentity] = useState<PlayerId | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [allPlayerPicks, setAllPlayerPicks] =
    useState<Record<PlayerId, PicksMap>>(EMPTY_PLAYERS);
  const [officialResults, setOfficialResults] = useState<PicksMap>({});
  const [apiVerifiedResults, setApiVerifiedResults] = useState<PicksMap>({});
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [liveGameTimes, setLiveGameTimes] = useState<Record<string, number>>({});
  const [liveMeta, setLiveMeta] = useState<Record<string, LiveMatchMeta>>({});
  const [nowMs, setNowMs] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Tick clock every 15s so games lock automatically at their exact start time
  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  // Restore user's chosen identity or prompt them on first visit
  useEffect(() => {
    try {
      const savedId = localStorage.getItem(IDENTITY_STORAGE_KEY) as PlayerId | null;
      if (savedId && ["jill", "zara", "leila", "umair"].includes(savedId)) {
        setMyIdentity(savedId);
        setActiveMode(savedId);
      } else {
        setIsPickerOpen(true);
      }
    } catch {
      setIsPickerOpen(true);
    }
  }, []);

  const handleSelectIdentity = useCallback((id: PlayerId) => {
    setMyIdentity(id);
    setActiveMode(id);
    setIsPickerOpen(false);
    try {
      localStorage.setItem(IDENTITY_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  // Hydrate from URL hash -> API -> localStorage
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      // 1. Check URL share hash first
      if (typeof window !== "undefined" && window.location.hash.startsWith("#data=")) {
        try {
          const raw = decodeURIComponent(window.location.hash.slice(6));
          const parsed = JSON.parse(atob(raw));
          if (!cancelled && parsed?.players) {
            setAllPlayerPicks({ ...EMPTY_PLAYERS, ...parsed.players });
            if (parsed.officialResults) setOfficialResults(parsed.officialResults);
            return;
          }
        } catch {
          // ignore malformed hash
        }
      }

      // 2. Try server API
      try {
        const res = await fetch("/api/brackets", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data?.players) {
            const hasServerData =
              Object.values(data.players as Record<string, PicksMap>).some(
                (p) => Object.keys(p).length > 0
              ) || Object.keys(data.officialResults ?? {}).length > 0;

            if (hasServerData) {
              setAllPlayerPicks({ ...EMPTY_PLAYERS, ...data.players });
              setOfficialResults(data.officialResults ?? {});
              return;
            }
          }
        }
      } catch {
        // fall through to localStorage
      }

      // 3. Fallback to localStorage
      try {
        const local = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (local && !cancelled) {
          const parsed = JSON.parse(local);
          if (parsed?.players) setAllPlayerPicks({ ...EMPTY_PLAYERS, ...parsed.players });
          if (parsed?.officialResults) setOfficialResults(parsed.officialResults);
        }
      } catch {
        // ignore
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistUpdate = useCallback(
    async (
      nextPlayers: Record<PlayerId, PicksMap>,
      nextOfficial: PicksMap,
      changedType: "player" | "official",
      changedPlayerId?: PlayerId
    ) => {
      setSaveStatus("saving");
      try {
        localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify({ players: nextPlayers, officialResults: nextOfficial })
        );
      } catch {
        // ignore
      }

      try {
        await fetch("/api/brackets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            changedType === "player" && changedPlayerId
              ? {
                  type: "player",
                  playerId: changedPlayerId,
                  picks: nextPlayers[changedPlayerId],
                }
              : { type: "official", picks: nextOfficial }
          ),
        });
      } catch {
        // localStorage already saved
      }

      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 1500);
    },
    []
  );

  const activePicks = useMemo(() => {
    if (activeMode === "compare" || activeMode === "official") {
      return officialResults;
    }
    return allPlayerPicks[activeMode] ?? {};
  }, [activeMode, allPlayerPicks, officialResults]);

  const resolved = useMemo(
    () =>
      resolveBracket(
        activePicks,
        activeMode === "compare" || activeMode === "official"
          ? undefined
          : officialResults
      ),
    [activePicks, activeMode, officialResults]
  );

  const liveStatuses = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [k, v] of Object.entries(liveMeta)) {
      map[k] = v.status;
    }
    return map;
  }, [liveMeta]);

  const lockedIds = useMemo(() => {
    const set = new Set<string>();
    for (const m of ALL_MATCHUPS) {
      if (isMatchupLocked(m.id, nowMs, liveGameTimes, officialResults, liveStatuses)) {
        set.add(m.id);
      }
    }
    return set;
  }, [nowMs, liveGameTimes, officialResults, liveStatuses]);

  const syncNcaaScores = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/sync-ncaa", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.gameTimes) setLiveGameTimes(data.gameTimes);
      if (data.liveMeta) setLiveMeta(data.liveMeta);
      if (data.syncedAt) setLastSyncedAt(data.syncedAt);

      if (data.officialResults && Object.keys(data.officialResults).length > 0) {
        setApiVerifiedResults(data.officialResults);
        setOfficialResults((prev) => {
          const merged = { ...prev, ...data.officialResults };
          if (JSON.stringify(merged) !== JSON.stringify(prev)) {
            persistUpdate(allPlayerPicks, merged, "official");
          }
          return merged;
        });
      }
    } catch {
      // ignore transient network errors
    } finally {
      setIsSyncing(false);
    }
  }, [allPlayerPicks, persistUpdate]);

  // Auto-sync NCAA scores on load and every 2 minutes
  useEffect(() => {
    syncNcaaScores();
    const id = setInterval(syncNcaaScores, 120000);
    return () => clearInterval(id);
  }, [syncNcaaScores]);

  const handlePick = useCallback(
    (matchId: string, teamId: string) => {
      if (activeMode === "compare") return;

      if (activeMode === "official") {
        const nextOfficial = applyPickWithCascade(officialResults, matchId, teamId);
        setOfficialResults(nextOfficial);
        persistUpdate(allPlayerPicks, nextOfficial, "official");
        return;
      }

      if (lockedIds.has(matchId)) return;

      const current = allPlayerPicks[activeMode] ?? {};
      const nextPlayerPicks = applyPickWithCascade(
        current,
        matchId,
        teamId,
        officialResults
      );
      const nextAll = { ...allPlayerPicks, [activeMode]: nextPlayerPicks };
      setAllPlayerPicks(nextAll);
      persistUpdate(nextAll, officialResults, "player", activeMode);
    },
    [activeMode, allPlayerPicks, lockedIds, officialResults, persistUpdate]
  );

  const handleAutoFill = () => {
    if (activeMode === "compare") return;
    if (activeMode === "official") {
      const nextOfficial = autoFillChalk(officialResults);
      setOfficialResults(nextOfficial);
      persistUpdate(allPlayerPicks, nextOfficial, "official");
      return;
    }
    const nextPlayerPicks = autoFillChalk(
      allPlayerPicks[activeMode] ?? {},
      lockedIds,
      officialResults
    );
    const nextAll = { ...allPlayerPicks, [activeMode]: nextPlayerPicks };
    setAllPlayerPicks(nextAll);
    persistUpdate(nextAll, officialResults, "player", activeMode);
  };

  const handleClear = () => {
    if (activeMode === "compare") return;
    if (activeMode === "official") {
      setOfficialResults({});
      persistUpdate(allPlayerPicks, {}, "official");
      return;
    }
    // Preserve picks for already-locked matches
    const current = allPlayerPicks[activeMode] ?? {};
    const kept: PicksMap = {};
    for (const [mId, tId] of Object.entries(current)) {
      if (lockedIds.has(mId)) kept[mId] = tId;
    }
    const nextAll = { ...allPlayerPicks, [activeMode]: kept };
    setAllPlayerPicks(nextAll);
    persistUpdate(nextAll, officialResults, "player", activeMode);
  };

  const handleShare = async () => {
    const payload = btoa(
      JSON.stringify({ players: allPlayerPicks, officialResults })
    );
    const url = `${window.location.origin}${window.location.pathname}#data=${encodeURIComponent(
      payload
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.location.hash = `data=${encodeURIComponent(payload)}`;
    }
  };

  const activePlayerObj = PLAYERS.find((p) => p.id === activeMode);
  const totalApiConcluded = Object.keys(apiVerifiedResults).length;
  const activePlayerScore = useMemo(() => {
    if (!activePlayerObj) return null;
    return scoreBracket(allPlayerPicks[activePlayerObj.id] ?? {}, apiVerifiedResults);
  }, [activePlayerObj, allPlayerPicks, apiVerifiedResults]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* Top Navigation & Family Switcher */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2.5 shadow-xs backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-xs">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              2026 NCAA Women&apos;s Volleyball
            </h1>
            <p className="text-[11px] text-slate-500">
              Family Bracket • Drag to pan, scroll to zoom, click teams to pick
            </p>
          </div>
        </div>

        {/* Player Pills — Prominent Identity & Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200/80 cursor-pointer"
            title="Identify yourself or switch player"
          >
            <Users className="h-3.5 w-3.5 text-slate-600" />
            <span>{myIdentity ? "Switch:" : "Who are you?"}</span>
          </button>

          {PLAYERS.map((p) => {
            const count = Object.keys(allPlayerPicks[p.id] ?? {}).length;
            const isActive = activeMode === p.id;
            const isMe = myIdentity === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveMode(p.id)}
                className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold transition-all cursor-pointer ${
                  isActive
                    ? `${p.bgLight} ${p.border} ${p.text} shadow-sm ring-2 ring-offset-1 ring-slate-900/10`
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  style={{ backgroundColor: p.color }}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-xs"
                >
                  {p.initial}
                </span>
                <span>{p.name}</span>
                {isMe && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                    <UserCheck className="h-2.5 w-2.5" />
                    You
                  </span>
                )}
                <span className="text-[11px] font-semibold opacity-65 tabular-nums">
                  {count}/63
                </span>
                {totalApiConcluded > 0 && (
                  <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
                    {scoreBracket(allPlayerPicks[p.id] ?? {}, apiVerifiedResults).points} pts
                  </span>
                )}
              </button>
            );
          })}

          <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

          <button
            type="button"
            onClick={() => setActiveMode("compare")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeMode === "compare"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Compare All 4</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode("official")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeMode === "official"
                ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Enter Results</span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {saveStatus === "saved" && (
            <span className="mr-1 text-[11px] font-medium text-emerald-600">
              Saved
            </span>
          )}
          {activeMode !== "compare" && (
            <>
              <button
                type="button"
                onClick={handleAutoFill}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Fill remaining matchups with higher seeds"
              >
                <Wand2 className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden md:inline">Auto-Fill Chalk</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                title="Clear current bracket"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={syncNcaaScores}
            disabled={isSyncing}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
            title={
              lastSyncedAt
                ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                : "Sync official NCAA scores & start times"
            }
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 ${isSyncing ? "animate-spin" : ""}`} />
            <span className="hidden lg:inline">Sync NCAA</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLeaderboardOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-600 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 cursor-pointer"
            title="Copy shareable link with all 4 brackets"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{copiedLink ? "Copied!" : "Share"}</span>
          </button>
        </div>
      </header>

      {/* Active Mode Banner */}
      <div
        className={`z-10 flex items-center justify-between border-b border-slate-200/80 px-4 py-1.5 text-xs ${
          activePlayerObj ? activePlayerObj.bgLight : "bg-white/90"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          {activePlayerObj ? (
            <>
              <span
                style={{ backgroundColor: activePlayerObj.color }}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
              >
                {activePlayerObj.initial}
              </span>
              <span>
                Editing{" "}
                <strong style={{ color: activePlayerObj.color }}>
                  {activePlayerObj.name}&apos;s
                </strong>{" "}
                bracket — click any team to advance them.
                {activePlayerScore && totalApiConcluded > 0 && (
                  <span className="ml-2 font-bold text-emerald-700">
                    • Score: {activePlayerScore.points}/{activePlayerScore.decided} pts (NCAA API verified)
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="ml-1 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 hover:bg-white cursor-pointer"
              >
                Not {activePlayerObj.name}? Switch person
              </button>
            </>
          ) : activeMode === "compare" ? (
            <span>
              <strong>Compare Mode:</strong> Viewing official bracket with all 4 family badges (
              <span className="font-bold text-rose-600">J</span>,{" "}
              <span className="font-bold text-blue-600">Z</span>,{" "}
              <span className="font-bold text-emerald-600">L</span>,{" "}
              <span className="font-bold text-amber-600">U</span>).
            </span>
          ) : (
            <span>
              <strong>Official Results Mode:</strong> Click real tournament winners as games finish Dec 3–20 to score everyone&apos;s brackets!
            </span>
          )}
        </div>
        <div className="hidden sm:block text-[11px] text-slate-500">
          64 Teams • First Round starts Thu, Dec 3
        </div>
      </div>

      {/* Interactive Zoom & Mini-Map Bracket Canvas */}
      <BracketCanvas
        resolved={resolved}
        activePlayerId={activeMode}
        allPlayerPicks={allPlayerPicks}
        officialResults={officialResults}
        lockedIds={lockedIds}
        liveMeta={liveMeta}
        onPick={handlePick}
      />

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        allPlayerPicks={allPlayerPicks}
        verifiedResults={apiVerifiedResults}
        onSelectPlayer={(id) => setActiveMode(id)}
      />

      <PlayerPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        canDismiss={Boolean(myIdentity)}
        currentIdentity={myIdentity}
        allPlayerPicks={allPlayerPicks}
        onSelectIdentity={handleSelectIdentity}
        onSelectCompare={() => {
          setActiveMode("compare");
          setIsPickerOpen(false);
        }}
      />
    </div>
  );
}
