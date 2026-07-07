import { useMemo, useState } from 'react';
import { play, vibrate } from '../lib/sound';
import { taskMapOf, useAppStore } from '../store/useAppStore';
import type { Claim } from '../types';
import { SwipeCard } from './SwipeCard';
import { CATEGORY_EMOJI, Confetti, PrimaryButton, Screen } from './ui';

export function Session() {
  const deckIds = useAppStore((s) => s.deckIds);
  const customTasks = useAppStore((s) => s.customTasks);
  const session = useAppStore((s) => s.session);
  const nicknames = useAppStore((s) => s.nicknames);
  const soundOn = useAppStore((s) => s.soundOn);
  const setSoundOn = useAppStore((s) => s.setSoundOn);
  const answerCurrent = useAppStore((s) => s.answerCurrent);
  const undoLast = useAppStore((s) => s.undoLast);

  const taskMap = useMemo(() => taskMapOf({ customTasks }), [customTasks]);
  const deck = useMemo(
    () => deckIds.map((id) => taskMap.get(id)).filter((t) => t !== undefined),
    [deckIds, taskMap],
  );

  const [breakDismissedFor, setBreakDismissedFor] = useState(-1);

  const index = session.index;
  const partner = session.current;
  const task = deck[index];
  const next = deck[index + 1];

  if (!partner || !task) return null;

  const prev = index > 0 ? deck[index - 1] : null;
  const showChapterBreak = prev !== null && prev.category !== task.category && breakDismissedFor !== index;

  const progress = Math.round((index / deck.length) * 100);

  const commit = (claim: Claim, firstHeard?: boolean) => {
    if (claim === 'SKIP') play('skip', soundOn);
    else if (firstHeard) play('firstHeard', soundOn);
    else play(claim as 'ME' | 'PARTNER' | 'BOTH' | 'NOBODY', soundOn);
    vibrate();
    answerCurrent({ taskId: task.id, claim, firstHeard });
  };

  if (showChapterBreak && prev) {
    return (
      <Screen className="items-center justify-center text-center">
        <Confetti count={20} />
        <div className="anim-pop-in text-6xl">{CATEGORY_EMOJI[prev.category]}</div>
        <h2 className="anim-rise-1 mt-6 text-2xl font-bold">{prev.category}エリア、踏破!</h2>
        <p className="anim-rise-2 mt-3 text-sm text-ink-soft">
          地図の完成度 {progress}%。つぎは「{task.category}」のエリアです。
        </p>
        <div className="anim-rise-3 mt-10 w-full">
          <PrimaryButton
            onClick={() => {
              play('chapter', soundOn);
              setBreakDismissedFor(index);
            }}
          >
            {CATEGORY_EMOJI[task.category]} {task.category}エリアへすすむ
          </PrimaryButton>
        </div>
      </Screen>
    );
  }

  return (
    <Screen className="pb-5">
      {/* ヘッダー: 進捗 */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-ink-soft">
          <span>{nicknames[partner]}の仕分け</span>
          <div className="flex items-center gap-3">
            <span>
              地図の完成度 <span className="text-ink">{progress}%</span>
            </span>
            <button
              type="button"
              aria-label="効果音の切り替え"
              onClick={() => setSoundOn(!soundOn)}
              className="rounded-full border border-line bg-card px-2 py-1"
            >
              {soundOn ? '🔊' : '🔇'}
            </button>
          </div>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-us transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* カードスタック */}
      <div className="relative flex-1" style={{ minHeight: '380px' }}>
        {next && (
          <div className="absolute inset-0 translate-y-2 scale-[0.96] rounded-3xl border border-line bg-card opacity-60" />
        )}
        <SwipeCard key={task.id} task={task} onCommit={commit} />
      </div>

      {/* 方向ガイド + タップ操作(スワイプの代替) */}
      <div className="mt-5 grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => commit('PARTNER')}
          className="rounded-xl border border-partner/40 bg-partner-soft py-2.5 text-[11px] font-bold text-partner transition active:scale-95"
        >
          ← パートナー
        </button>
        <button
          type="button"
          onClick={() => commit('NOBODY')}
          className="rounded-xl border border-nobody/40 bg-nobody-soft py-2.5 text-[11px] font-bold text-nobody transition active:scale-95"
        >
          ↓ だれも
        </button>
        <button
          type="button"
          onClick={() => commit('BOTH')}
          className="rounded-xl border border-us/40 bg-us-soft py-2.5 text-[11px] font-bold text-us transition active:scale-95"
        >
          ↑ ふたりで
        </button>
        <button
          type="button"
          onClick={() => commit('ME')}
          className="rounded-xl border border-me/40 bg-me-soft py-2.5 text-[11px] font-bold text-me transition active:scale-95"
        >
          わたし →
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          play('undo', soundOn);
          undoLast();
        }}
        disabled={index === 0}
        className="mt-3 py-2 text-center text-xs font-bold text-ink-soft disabled:opacity-30"
      >
        ↩ 1枚もどす
      </button>
    </Screen>
  );
}
