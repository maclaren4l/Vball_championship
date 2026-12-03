"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Trophy } from "lucide-react";
import {
  ALL_MATCHUPS,
  Matchup,
  PicksMap,
  REGIONS,
  RegionId,
  ResolvedMatchup,
  TEAMS_BY_ID,
} from "@/data/bracket2026";
import { CARD_HEIGHT, CARD_WIDTH, MatchupCard } from "./MatchupCard";
import { JumpTarget, MiniMap } from "./MiniMap";
import type { LiveMatchMeta } from "@/app/api/sync-ncaa/route";

const X_PAD = 40;
const Y_TOP = 64;
const R1_STEP = 84;
const REGION_HEIGHT = 8 * R1_STEP - 10; // 662
const REGION_GAP = 64;
const Y_BOTTOM = Y_TOP + REGION_HEIGHT + REGION_GAP; // 790
const COL_STEP = CARD_WIDTH + 32; // 236

export const CANVAS_WIDTH = X_PAD * 2 + 10 * COL_STEP + CARD_WIDTH; // 2644
export const CANVAS_HEIGHT = Y_BOTTOM + REGION_HEIGHT + 64; // 1516

function getMatchCoords(m: Matchup): { x: number; y: number } {
  if (m.region === "final-four") {
    const midY = (Y_TOP + 3.5 * R1_STEP + (Y_BOTTOM + 3.5 * R1_STEP)) / 2;
    if (m.id === "semi-left") return { x: X_PAD + 4 * COL_STEP, y: midY };
    if (m.id === "championship") return { x: X_PAD + 5 * COL_STEP, y: midY };
    return { x: X_PAD + 6 * COL_STEP, y: midY };
  }

  const isTop = m.region === "lincoln" || m.region === "louisville";
  const isLeft = m.region === "lincoln" || m.region === "lexington";
  const baseY = isTop ? Y_TOP : Y_BOTTOM;

  const span = Math.pow(2, m.round - 1);
  const centerSlot = m.slotIndex * span + (span - 1) / 2;
  const y = baseY + centerSlot * R1_STEP;

  const colIndex = isLeft ? m.round - 1 : 10 - (m.round - 1);
  const x = X_PAD + colIndex * COL_STEP;

  return { x, y };
}

interface BracketCanvasProps {
  resolved: Record<string, ResolvedMatchup>;
  activePlayerId: "jill" | "zara" | "leila" | "umair" | "compare" | "official";
  allPlayerPicks: Record<"jill" | "zara" | "leila" | "umair", PicksMap>;
  officialResults: PicksMap;
  lockedIds: Set<string>;
  liveMeta: Record<string, LiveMatchMeta>;
  onPick: (matchId: string, teamId: string) => void;
}

export function BracketCanvas({
  resolved,
  activePlayerId,
  allPlayerPicks,
  officialResults,
  lockedIds,
  liveMeta,
  onPick,
}: BracketCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 760 });
  const [scale, setScale] = useState(0.72);
  const [pan, setPan] = useState({ x: 24, y: 16 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );

  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setViewport({ width: rect.width, height: rect.height });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const fitScreen = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const s = Math.min(
      (rect.width - 32) / CANVAS_WIDTH,
      (rect.height - 32) / CANVAS_HEIGHT,
      1
    );
    const clamped = Math.max(0.35, Math.min(1.2, s));
    setScale(clamped);
    setPan({
      x: (rect.width - CANVAS_WIDTH * clamped) / 2,
      y: (rect.height - CANVAS_HEIGHT * clamped) / 2,
    });
  }, []);

  // Fit on initial mount
  useEffect(() => {
    fitScreen();
  }, [fitScreen]);

  const handleZoom = useCallback(
    (delta: number) => {
      setScale((prev) => {
        const next = Math.max(0.35, Math.min(1.4, Number((prev + delta).toFixed(2))));
        const cx = viewport.width / 2;
        const cy = viewport.height / 2;
        setPan((p) => ({
          x: cx - ((cx - p.x) / prev) * next,
          y: cy - ((cy - p.y) / prev) * next,
        }));
        return next;
      });
    },
    [viewport]
  );

  const panToCanvasPoint = useCallback(
    (canvasX: number, canvasY: number, targetScale?: number) => {
      const s = targetScale ?? scale;
      if (targetScale) setScale(targetScale);
      setPan({
        x: viewport.width / 2 - canvasX * s,
        y: viewport.height / 2 - canvasY * s,
      });
    },
    [scale, viewport]
  );

  const handleJump = useCallback(
    (target: JumpTarget) => {
      if (target === "fit") {
        fitScreen();
        return;
      }
      const zoomLevel = Math.max(0.82, Math.min(1, viewport.width / 1100));
      const centers: Record<Exclude<JumpTarget, "fit">, { x: number; y: number }> = {
        lincoln: { x: 480, y: Y_TOP + REGION_HEIGHT / 2 },
        lexington: { x: 480, y: Y_BOTTOM + REGION_HEIGHT / 2 },
        "final-four": { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
        louisville: { x: CANVAS_WIDTH - 480, y: Y_TOP + REGION_HEIGHT / 2 },
        pittsburgh: { x: CANVAS_WIDTH - 480, y: Y_BOTTOM + REGION_HEIGHT / 2 },
      };
      const c = centers[target];
      panToCanvasPoint(c.x, c.y, zoomLevel);
    },
    [fitScreen, panToCanvasPoint, viewport.width]
  );

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 0.08 : -0.08;

      setScale((prev) => {
        const next = Math.max(0.35, Math.min(1.4, Number((prev + factor).toFixed(2))));
        setPan((p) => ({
          x: mouseX - ((mouseX - p.x) / prev) * next,
          y: mouseY - ((mouseY - p.y) / prev) * next,
        }));
        return next;
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const champResolved = resolved["championship"];
  const champTeam = champResolved?.winnerId
    ? TEAMS_BY_ID[champResolved.winnerId]
    : undefined;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative flex-1 overflow-hidden bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] bg-slate-50 select-none touch-none ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <div
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: "0 0",
        }}
        className="relative"
      >
        {/* Region Headers */}
        {REGIONS.map((reg) => {
          const isLeft = reg.side === "left";
          const isTop = reg.quadrant.startsWith("top");
          const x = isLeft ? X_PAD : CANVAS_WIDTH - X_PAD - 340;
          const y = (isTop ? Y_TOP : Y_BOTTOM) - 38;
          return (
            <div
              key={reg.id}
              style={{ left: x, top: y, width: 340 }}
              className={`absolute flex items-center gap-2 ${
                isLeft ? "justify-start" : "justify-end"
              }`}
            >
              <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold tracking-wide text-white shadow-xs">
                {reg.name}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {reg.topSeed}
              </span>
            </div>
          );
        })}

        {/* Final Four Header */}
        <div
          style={{ left: X_PAD + 4 * COL_STEP, top: 615, width: CARD_WIDTH * 3 + 64 }}
          className="absolute text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 shadow-xs">
            <Trophy className="h-3.5 w-3.5 text-amber-600" />
            2026 Final Four • Alamodome, San Antonio
          </div>
        </div>

        {/* SVG Connector Lines */}
        <svg
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="pointer-events-none absolute inset-0"
        >
          {ALL_MATCHUPS.map((m) => {
            if (!m.nextMatchId) return null;
            const nextM = ALL_MATCHUPS.find((x) => x.id === m.nextMatchId);
            if (!nextM) return null;

            const from = getMatchCoords(m);
            const to = getMatchCoords(nextM);

            const fromCenterY = from.y + CARD_HEIGHT / 2;
            const toCenterY = to.y + CARD_HEIGHT / 2;

            // Determine horizontal direction
            const goingRight = to.x > from.x;
            const startX = goingRight ? from.x + CARD_WIDTH : from.x;
            const endX = goingRight ? to.x : to.x + CARD_WIDTH;
            const midX = (startX + endX) / 2;

            const isHighlighted = Boolean(resolved[m.id]?.winnerId);

            return (
              <path
                key={`${m.id}->${nextM.id}`}
                d={`M ${startX} ${fromCenterY} H ${midX} V ${toCenterY} H ${endX}`}
                fill="none"
                stroke={isHighlighted ? "#64748b" : "#cbd5e1"}
                strokeWidth={isHighlighted ? 2 : 1.5}
              />
            );
          })}
        </svg>

        {/* Matchup Cards */}
        {ALL_MATCHUPS.map((m) => {
          const coords = getMatchCoords(m);
          return (
            <div
              key={m.id}
              style={{ left: coords.x, top: coords.y }}
              className="absolute"
            >
              <MatchupCard
                resolved={resolved[m.id]}
                activePlayerId={activePlayerId}
                allPlayerPicks={allPlayerPicks}
                officialResults={officialResults}
                isLocked={lockedIds.has(m.id)}
                liveMeta={liveMeta[m.id]}
                onPick={onPick}
                isChampionship={m.id === "championship"}
              />
            </div>
          );
        })}

        {/* Champion Banner below Championship Card */}
        <div
          style={{
            left: X_PAD + 5 * COL_STEP,
            top:
              (Y_TOP + 3.5 * R1_STEP + (Y_BOTTOM + 3.5 * R1_STEP)) / 2 +
              CARD_HEIGHT +
              16,
            width: CARD_WIDTH,
          }}
          className="absolute rounded-xl border border-amber-300 bg-gradient-to-b from-amber-50 to-white p-3 text-center shadow-sm"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
            2026 National Champion
          </div>
          {champTeam ? (
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <img
                src={champTeam.logoUrl}
                alt={champTeam.name}
                className="h-6 w-6 object-contain"
              />
              <span className="text-sm font-extrabold text-slate-900">
                {champTeam.name}
              </span>
            </div>
          ) : (
            <div className="mt-1 text-xs italic text-slate-400">
              Select winner above
            </div>
          )}
        </div>
      </div>

      {/* Floating Zoom & Mini-Map */}
      <MiniMap
        canvasWidth={CANVAS_WIDTH}
        canvasHeight={CANVAS_HEIGHT}
        viewportWidth={viewport.width}
        viewportHeight={viewport.height}
        pan={pan}
        scale={scale}
        onZoom={handleZoom}
        onJump={handleJump}
        onPanToCanvasPoint={panToCanvasPoint}
      />
    </div>
  );
}
