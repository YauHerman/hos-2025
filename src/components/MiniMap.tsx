import React from 'react';
import { FLAT_METADATA, WINDOWS } from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';
import type { CameraPoseInfo } from './FlatViewport3D';

interface MiniMapProps {
  planId: PlanId;
  pose: CameraPoseInfo;
  onTeleport: (xMm: number, yMm: number) => void;
}

export const MiniMap: React.FC<MiniMapProps> = ({ planId, pose, onTeleport }) => {
  const plan = getPlanConfig(planId);
  const scale = 0.025; // ~175px wide
  const pad = 12;
  const W = Math.round(FLAT_METADATA.boundsMm.maxX * scale + pad * 2);
  const H = Math.round(FLAT_METADATA.boundsMm.maxY * scale + pad * 2);

  const px = (mm: number) => pad + mm * scale;
  const py = (mm: number) => pad + mm * scale;

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const xMm = (cx - pad) / scale;
    const yMm = (cy - pad) / scale;
    if (xMm > 300 && xMm < 6400 && yMm > 300 && yMm < 6050) {
      onTeleport(xMm, yMm);
    }
  };

  const clampX = Math.max(-200, Math.min(7200, pose.xMm));
  const clampY = Math.max(-200, Math.min(6400, pose.yMm));

  return (
    <div className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-2.5 shadow-2xl backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Mini-Map ({plan.shortLabel})</span>
        <span className="text-amber-400">N ↖</span>
      </div>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        onClick={handleClick}
        className="cursor-pointer rounded-lg bg-slate-950/80"
      >
        {/* Room footprints */}
        {plan.rooms.map((room) =>
          room.rects.map((r, i) => (
            <rect
              key={`${room.id}-${i}`}
              x={px(r.x1)}
              y={py(r.y1)}
              width={(r.x2 - r.x1) * scale}
              height={(r.y2 - r.y1) * scale}
              fill={
                room.floorType === 'oak'
                  ? '#334155'
                  : room.floorType === 'tile_bath'
                    ? '#1e293b'
                    : '#263038'
              }
            />
          ))
        )}

        {/* Furniture footprints */}
        {plan.furniture.filter((f) => f.zBottom < 1600).map((f) => (
          <rect
            key={f.id}
            x={px(f.x1)}
            y={py(f.y1)}
            width={Math.max(1.5, (f.x2 - f.x1) * scale)}
            height={Math.max(1.5, (f.y2 - f.y1) * scale)}
            fill="#94a3b8"
            fillOpacity={0.28}
            stroke="#cbd5e1"
            strokeOpacity={0.35}
            strokeWidth={0.5}
          />
        ))}

        {/* Solid walls */}
        {plan.wallBoxes.filter((w) => w.zBottom < 1200).map((w) => (
          <rect
            key={w.id}
            x={px(w.x1)}
            y={py(w.y1)}
            width={Math.max(1.5, (w.x2 - w.x1) * scale)}
            height={Math.max(1.5, (w.y2 - w.y1) * scale)}
            fill={
              w.kind === 'structural'
                ? '#cbd5e1'
                : w.kind === 'non_alterable'
                  ? '#f87171'
                  : '#64748b'
            }
          />
        ))}

        {/* Windows */}
        {WINDOWS.map((win) => (
          <rect
            key={win.id}
            x={px(win.x1)}
            y={py(win.y1)}
            width={Math.max(2, (win.x2 - win.x1) * scale)}
            height={Math.max(2, (win.y2 - win.y1) * scale)}
            fill="#38bdf8"
          />
        ))}

        {/* Doors */}
        {plan.doors.map((d) => (
          <rect
            key={d.id}
            x={px(d.x1)}
            y={py(d.y1)}
            width={Math.max(2, (d.x2 - d.x1) * scale)}
            height={Math.max(2, (d.y2 - d.y1) * scale)}
            fill="#f59e0b"
            fillOpacity={0.65}
          />
        ))}

        {/* Camera indicator + FOV cone */}
        <g transform={`translate(${px(clampX)}, ${py(clampY)}) rotate(${pose.yawDeg})`}>
          <polygon points="0,0 -11,-24 11,-24" fill="rgba(245, 158, 11, 0.28)" />
          <circle cx="0" cy="0" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
};
