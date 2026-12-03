"use client";

import React from "react";
import { Maximize2, Minus, Plus } from "lucide-react";

export type JumpTarget =
  | "lincoln"
  | "lexington"
  | "final-four"
  | "louisville"
  | "pittsburgh"
  | "fit";

interface MiniMapProps {
  canvasWidth: number;
  canvasHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  pan: { x: number; y: number };
  scale: number;
  onZoom: (delta: number) => void;
  onJump: (target: JumpTarget) => void;
  onPanToCanvasPoint: (canvasX: number, canvasY: number) => void;
}

const MAP_W = 196;
const MAP_H = 104;

export function MiniMap({
  canvasWidth,
  canvasHeight,
  viewportWidth,
  viewportHeight,
  pan,
  scale,
  onZoom,
  onJump,
  onPanToCanvasPoint,
}: MiniMapProps) {
  const ratioX = MAP_W / canvasWidth;
  const ratioY = MAP_H / canvasHeight;

  // Visible canvas rectangle in canvas coordinates
  const visX = -pan.x / scale;
  const visY = -pan.y / scale;
  const visW = viewportWidth / scale;
  const visH = viewportHeight / scale;

  const boxLeft = Math.max(0, Math.min(MAP_W - 12, visX * ratioX));
  const boxTop = Math.max(0, Math.min(MAP_H - 12, visY * ratioY));
  const boxW = Math.max(14, Math.min(MAP_W - boxLeft, visW * ratioX));
  const boxH = Math.max(10, Math.min(MAP_H - boxTop, visH * ratioY));

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / ratioX;
    const clickY = (e.clientY - rect.top) / ratioY;
    onPanToCanvasPoint(clickX, clickY);
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col gap-2 rounded-2xl border border-slate-200/90 bg-white/95 p-2.5 shadow-xl backdrop-blur-md">
      {/* Quick-Jump Region Pills */}
      <div className="flex flex-wrap items-center justify-between gap-1 max-w-[208px]">
        {(
          [
            { id: "lincoln", label: "Nebraska" },
            { id: "louisville", label: "Louisville" },
            { id: "final-four", label: "Final 4" },
            { id: "lexington", label: "Kentucky" },
            { id: "pittsburgh", label: "Pitt" },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => onJump(btn.id)}
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              btn.id === "final-four"
                ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Bird's-Eye Mini-Map */}
      <div
        onClick={handleMapClick}
        style={{ width: MAP_W, height: MAP_H }}
        className="relative cursor-crosshair overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
        title="Click anywhere to jump"
      >
        {/* Schematic quadrants */}
        <div className="absolute left-1.5 top-1.5 h-[44px] w-[72px] rounded border border-slate-200/80 bg-white/80 px-1 py-0.5 text-[7px] font-semibold text-slate-400">
          #1 NEB
        </div>
        <div className="absolute bottom-1.5 left-1.5 h-[44px] w-[72px] rounded border border-slate-200/80 bg-white/80 px-1 py-0.5 text-[7px] font-semibold text-slate-400">
          #1 UK
        </div>
        <div className="absolute right-1.5 top-1.5 h-[44px] w-[72px] rounded border border-slate-200/80 bg-white/80 px-1 py-0.5 text-right text-[7px] font-semibold text-slate-400">
          #1 LOU
        </div>
        <div className="absolute bottom-1.5 right-1.5 h-[44px] w-[72px] rounded border border-slate-200/80 bg-white/80 px-1 py-0.5 text-right text-[7px] font-semibold text-slate-400">
          #1 PITT
        </div>
        <div className="absolute left-1/2 top-1/2 flex h-7 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded border border-amber-300 bg-amber-50 text-[7px] font-bold text-amber-700">
          F4
        </div>

        {/* Current Viewport Box */}
        <div
          style={{
            left: boxLeft,
            top: boxTop,
            width: boxW,
            height: boxH,
          }}
          className="pointer-events-none absolute rounded-sm border-2 border-indigo-600 bg-indigo-500/15 transition-all duration-75"
        />
      </div>

      {/* Zoom Controls */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onZoom(-0.15)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Zoom out"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center text-xs font-semibold tabular-nums text-slate-700">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoom(0.15)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Zoom in"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onJump("fit")}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-slate-900 px-2.5 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
          title="Fit whole bracket"
        >
          <Maximize2 className="h-3 w-3" />
          Fit
        </button>
      </div>
    </div>
  );
}
