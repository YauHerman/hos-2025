import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface TouchWalkControlsProps {
  onMove: (vec: { x: number; y: number }) => void;
}

const MAX_RADIUS_PX = 36;

export const TouchWalkControls: React.FC<TouchWalkControlsProps> = ({ onMove }) => {
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const [thumbOffset, setThumbOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const resetStick = () => {
    activePointerIdRef.current = null;
    setActive(false);
    setThumbOffset({ x: 0, y: 0 });
    onMoveRef.current({ x: 0, y: 0 });
  };

  useEffect(() => {
    return () => {
      onMoveRef.current({ x: 0, y: 0 });
    };
  }, []);

  const updateFromClient = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS_PX) {
      dx = (dx / dist) * MAX_RADIUS_PX;
      dy = (dy / dist) * MAX_RADIUS_PX;
    }

    setThumbOffset({ x: dx, y: dy });
    onMoveRef.current({
      x: dx / MAX_RADIUS_PX,
      y: -dy / MAX_RADIUS_PX,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1.5 select-none">
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={resetStick}
        className={`relative flex h-28 w-28 touch-none items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
          active
            ? 'border-amber-400/70 bg-slate-900/75 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
            : 'border-slate-600/60 bg-slate-900/55 shadow-xl'
        }`}
        aria-label="Virtual movement joystick"
      >
        {/* Subtle inner ring */}
        <div className="pointer-events-none absolute inset-3 rounded-full border border-slate-500/25" />

        {/* Directional cues */}
        <ArrowUp className="pointer-events-none absolute top-2 h-3 w-3 text-slate-400/70" />
        <ArrowDown className="pointer-events-none absolute bottom-2 h-3 w-3 text-slate-400/70" />
        <ArrowLeft className="pointer-events-none absolute left-2 h-3 w-3 text-slate-400/70" />
        <ArrowRight className="pointer-events-none absolute right-2 h-3 w-3 text-slate-400/70" />

        {/* Draggable thumbstick */}
        <div
          style={{
            transform: `translate3d(${thumbOffset.x}px, ${thumbOffset.y}px, 0)`,
          }}
          className={`pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-lg transition-transform duration-75 ${
            active
              ? 'border-amber-300 bg-amber-500/90'
              : 'border-amber-400/70 bg-slate-800/90'
          }`}
        >
          <div className={`h-3 w-3 rounded-full ${active ? 'bg-slate-950' : 'bg-amber-400'}`} />
        </div>
      </div>
      <span className="rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-300 backdrop-blur">
        Drag to Walk
      </span>
    </div>
  );
};
