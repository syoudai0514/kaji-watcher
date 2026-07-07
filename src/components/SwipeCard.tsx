import { useRef, useState } from 'react';
import type { Claim, Task } from '../types';
import { CategoryChip } from './ui';

type Dir = 'ME' | 'PARTNER' | 'BOTH' | 'NOBODY';

const THRESHOLD = 80;

const OVERLAY: Record<Dir, { label: string; bg: string }> = {
  ME: { label: 'わたしが\nやっている', bg: 'rgba(224,94,65,0.92)' },
  PARTNER: { label: 'パートナーが\nやっている', bg: 'rgba(59,130,196,0.92)' },
  BOTH: { label: 'ふたりで\nやっている', bg: 'rgba(63,155,99,0.92)' },
  NOBODY: { label: 'だれも\nやっていない', bg: 'rgba(138,131,120,0.92)' },
};

function dominantDir(dx: number, dy: number): Dir {
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'ME' : 'PARTNER';
  return dy < 0 ? 'BOTH' : 'NOBODY';
}

const FLY: Record<Dir, { x: number; y: number; rot: number }> = {
  ME: { x: 480, y: -40, rot: 18 },
  PARTNER: { x: -480, y: -40, rot: -18 },
  BOTH: { x: 0, y: -640, rot: 0 },
  NOBODY: { x: 0, y: 640, rot: 0 },
};

export function SwipeCard({
  task,
  onCommit,
}: {
  task: Task;
  /** claim確定時に呼ぶ。アニメーション完了後に1回だけ発火する */
  onCommit: (claim: Claim, firstHeard?: boolean) => void;
}) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [leaving, setLeaving] = useState<{ dir: Dir; firstHeard?: boolean } | null>(null);
  const [skipping, setSkipping] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  const commit = (dir: Dir, firstHeard?: boolean) => {
    if (leaving || skipping) return;
    setLeaving({ dir, firstHeard });
    setDrag(null);
    window.setTimeout(() => onCommit(dir, firstHeard), 230);
  };

  const skip = () => {
    if (leaving || skipping) return;
    setSkipping(true);
    window.setTimeout(() => onCommit('SKIP'), 200);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (leaving || skipping) return;
    start.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current || leaving || skipping) return;
    setDrag({ dx: e.clientX - start.current.x, dy: e.clientY - start.current.y });
  };

  const onPointerUp = () => {
    if (!start.current || leaving || skipping) return;
    start.current = null;
    if (drag) {
      const dist = Math.max(Math.abs(drag.dx), Math.abs(drag.dy));
      if (dist >= THRESHOLD) {
        commit(dominantDir(drag.dx, drag.dy));
        return;
      }
    }
    setDrag(null);
  };

  const dx = leaving ? FLY[leaving.dir].x : (drag?.dx ?? 0);
  const dy = leaving ? FLY[leaving.dir].y : (drag?.dy ?? 0);
  const rot = leaving ? FLY[leaving.dir].rot : (drag?.dx ?? 0) / 18;
  const dir = drag ? dominantDir(drag.dx, drag.dy) : leaving?.dir;
  const overlayOpacity = leaving
    ? 1
    : drag
      ? Math.min(1, Math.max(Math.abs(drag.dx), Math.abs(drag.dy)) / THRESHOLD)
      : 0;

  return (
    <div className="absolute inset-0" style={{ touchAction: 'none' }}>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="anim-pop-in absolute inset-0 flex cursor-grab select-none flex-col overflow-hidden rounded-3xl border border-line bg-card p-6 shadow-[0_10px_30px_rgba(51,48,43,0.10)] active:cursor-grabbing"
        style={{
          transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`,
          transition: drag
            ? 'none'
            : leaving
              ? 'transform 0.25s cubic-bezier(0.4, 0, 1, 1)'
              : 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
          opacity: skipping ? 0 : 1,
        }}
      >
        <div className="flex items-start justify-between">
          <CategoryChip category={task.category} />
          <span className="rounded-full bg-nobody-soft px-2.5 py-1 text-xs font-bold text-ink-soft">
            {task.frequency}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-bold leading-snug">{task.name}</h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">{task.description}</p>
          {task.cognitiveLoad === 3 && (
            <span className="mt-4 rounded-full bg-me-soft px-3 py-1 text-xs font-bold text-me">
              気にかけ続ける系
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => commit('NOBODY', true)}
            className="flex-1 rounded-xl border border-line bg-paper py-2.5 text-xs font-bold text-ink-soft transition active:scale-95"
          >
            💡 この家事、初耳
          </button>
          <button
            type="button"
            onClick={skip}
            className="flex-1 rounded-xl border border-line bg-paper py-2.5 text-xs font-bold text-ink-soft transition active:scale-95"
          >
            うちには無い
          </button>
        </div>

        {dir && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-3xl"
            style={{ background: OVERLAY[dir].bg, opacity: overlayOpacity }}
          >
            <span className="whitespace-pre-line text-center text-3xl font-bold text-white drop-shadow">
              {leaving?.firstHeard ? '💡 初耳!' : OVERLAY[dir].label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
