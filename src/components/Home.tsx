import { useMemo } from 'react';
import { aggregateBurden } from '../logic/aggregate';
import { reconcile } from '../logic/reconcile';
import { CATEGORY_ORDER } from '../logic/deck';
import { taskMapOf, useAppStore } from '../store/useAppStore';
import type { Answer } from '../types';
import { CATEGORY_EMOJI, GhostButton, PrimaryButton, Screen } from './ui';

const COLOR = { A: '#e05e41', B: '#3b82c4', shared: '#3f9b63', none: '#e8e2d8' };

export function Home() {
  const go = useAppStore((s) => s.go);
  const deckIds = useAppStore((s) => s.deckIds);
  const customTasks = useAppStore((s) => s.customTasks);
  const answers = useAppStore((s) => s.answers);
  const session = useAppStore((s) => s.session);
  const nicknames = useAppStore((s) => s.nicknames);
  const resetSorting = useAppStore((s) => s.resetSorting);

  const bothDone = session.completed.A && session.completed.B;
  const halfDone = session.completed.A && !session.completed.B;
  const inProgress = session.current !== null;

  const map = useMemo(() => {
    if (!bothDone) return null;
    const tasks = taskMapOf({ customTasks });
    const mapA = new Map<string, Answer>(Object.entries(answers.A));
    const mapB = new Map<string, Answer>(Object.entries(answers.B));
    const verdicts = reconcile(deckIds, mapA, mapB);
    return CATEGORY_ORDER.map((category) => {
      const catVerdicts = verdicts.filter((v) => tasks.get(v.taskId)?.category === category);
      const burden = aggregateBurden(
        new Map([...tasks].filter(([, t]) => t.category === category)),
        catVerdicts,
      );
      const { A, B, shared, total } = burden.weighted;
      const none = total - A - B - shared;
      return { category, A, B, shared, none, total, count: catVerdicts.filter((v) => v.kind !== 'SKIPPED' && v.kind !== 'UNANSWERED').length };
    }).filter((r) => r.total > 0);
  }, [bothDone, deckIds, answers, customTasks]);

  return (
    <Screen>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">🗺️ 家事の地図</h1>
        <button
          type="button"
          aria-label="設定"
          onClick={() => go('settings')}
          className="rounded-full border border-line bg-card px-3 py-2 text-sm"
        >
          ⚙️
        </button>
      </div>

      {!bothDone && (
        <div className="rounded-3xl border border-line bg-card p-6">
          <div className="text-center text-5xl">🌫️</div>
          <h2 className="mt-4 text-center text-lg font-bold">
            {halfDone ? `のこりは${nicknames.B}の番` : '地図はまだ霧のなか'}
          </h2>
          <p className="mt-2 text-center text-xs leading-relaxed text-ink-soft">
            {halfDone
              ? `${nicknames.A}の仕分けは封筒の中。もうひとりが仕分けを終えると、ふたりの地図があらわれます。`
              : `おふたりに関係のある${deckIds.length}項目を地図に載せました。スワイプ仕分けで色を塗っていきましょう。`}
          </p>
          <div className="mt-6">
            <PrimaryButton onClick={() => go('sessionIntro')}>
              {inProgress ? '仕分けのつづきへ' : halfDone ? '交代して仕分けする' : '仕分けをはじめる'}
            </PrimaryButton>
          </div>
        </div>
      )}

      {bothDone && map && (
        <>
          <div className="mb-4 space-y-3">
            {map.map((row) => (
              <div key={row.category} className="rounded-2xl border border-line bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {CATEGORY_EMOJI[row.category]} {row.category}
                  </span>
                  <span className="text-xs font-bold text-ink-soft">{row.count}項目</span>
                </div>
                <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
                  {(['A', 'B', 'shared', 'none'] as const).map((k) =>
                    row[k] > 0 ? (
                      <div
                        key={k}
                        style={{ width: `${(row[k] / row.total) * 100}%`, background: COLOR[k] }}
                      />
                    ) : null,
                  )}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] font-bold text-ink-soft">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.A }} /> {nicknames.A}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.B }} /> {nicknames.B}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.shared }} /> ふたりで
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.none }} /> 無法地帯
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <PrimaryButton onClick={() => go('results')}>発見をもういちど見る</PrimaryButton>
            <GhostButton
              onClick={() => {
                if (window.confirm('いまの回答を消して、ふたりとも最初から仕分けし直します。よろしいですか?')) {
                  resetSorting();
                }
              }}
            >
              🔄 仕分けをやりなおす
            </GhostButton>
          </div>
        </>
      )}
    </Screen>
  );
}
