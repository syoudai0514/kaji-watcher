import { useEffect, useMemo, useState } from 'react';
import { aggregateBurden, burdenShares } from '../logic/aggregate';
import {
  findDiscoveries,
  findDoubleClaims,
  findNoMansLand,
  reconcile,
} from '../logic/reconcile';
import { play } from '../lib/sound';
import { taskMapOf, useAppStore } from '../store/useAppStore';
import type { Answer, Discovery, PartnerId, Task, VerdictKind } from '../types';
import { DonutChart } from './DonutChart';
import { CategoryChip, Confetti, GhostButton, PrimaryButton, Screen } from './ui';

const COLOR = { A: '#e05e41', B: '#3b82c4', shared: '#3f9b63' };

function DiscoveryList({
  items,
  tasks,
  emptyNote,
}: {
  items: Discovery[];
  tasks: Map<string, Task>;
  emptyNote: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center">
        <div className="text-4xl">🤝</div>
        <p className="mt-3 text-sm font-bold">{emptyNote}</p>
      </div>
    );
  }
  return (
    <ol className="space-y-2.5">
      {items.slice(0, 10).map((d, i) => {
        const task = tasks.get(d.taskId);
        if (!task) return null;
        return (
          <li
            key={d.taskId}
            className="anim-rise rounded-2xl border border-line bg-card p-4"
            style={{ animationDelay: `${Math.min(i, 6) * 0.07}s` }}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-lg font-bold text-ink-soft">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold">{task.name}</p>
                  {d.firstHeard && (
                    <span className="anim-stamp rounded-full bg-me px-2 py-0.5 text-[10px] font-bold text-white">
                      💡 初耳!
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{task.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <CategoryChip category={task.category} />
                  <span className="text-[10px] font-bold text-ink-soft">{task.frequency}</span>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const NML_LABEL: Partial<Record<VerdictKind, { label: string; note: string }>> = {
  NO_MANS_LAND: { label: '無法地帯', note: 'ふたりとも「だれもやっていない」' },
  PHANTOM: { label: 'お見合い中', note: 'ふたりとも「相手がやっている」と思っていた' },
  GAP_SOFT: { label: 'すれちがい', note: 'どちらかは「相手がやっている」と思っていた' },
};

export function Results() {
  const go = useAppStore((s) => s.go);
  const answers = useAppStore((s) => s.answers);
  const deckIds = useAppStore((s) => s.deckIds);
  const customTasks = useAppStore((s) => s.customTasks);
  const nicknames = useAppStore((s) => s.nicknames);
  const soundOn = useAppStore((s) => s.soundOn);

  const [step, setStep] = useState(0);

  const data = useMemo(() => {
    const tasks = taskMapOf({ customTasks });
    const mapA = new Map<string, Answer>(Object.entries(answers.A));
    const mapB = new Map<string, Answer>(Object.entries(answers.B));
    const verdicts = reconcile(deckIds, mapA, mapB);
    return {
      tasks,
      verdicts,
      discoveriesA: findDiscoveries(tasks, mapA, mapB, 'A'),
      discoveriesB: findDiscoveries(tasks, mapA, mapB, 'B'),
      doubles: findDoubleClaims(verdicts),
      noMansLand: findNoMansLand(verdicts),
      burden: aggregateBurden(tasks, verdicts),
    };
  }, [answers, deckIds, customTasks]);

  useEffect(() => {
    play('reveal', soundOn);
    window.scrollTo(0, 0);
  }, [step, soundOn]);

  const shares = burdenShares(data.burden);

  const discoveryStep = (viewer: PartnerId, sub: string) => {
    const partner = viewer === 'A' ? 'B' : 'A';
    const items = viewer === 'A' ? data.discoveriesA : data.discoveriesB;
    return {
      key: `discovery-${viewer}`,
      act: `第2幕 ${sub}`,
      title: `${nicknames[viewer]}が知らなかった、\n${nicknames[partner]}の家事`,
      lead: `${nicknames[viewer]}はこのリストを見てください。${nicknames[partner]}が担っていた家事です。`,
      body: (
        <DiscoveryList
          items={items}
          tasks={data.tasks}
          emptyNote={`ズレはほとんどありませんでした。${nicknames[partner]}の家事をよく見ているふたりです`}
        />
      ),
    };
  };

  const steps = [
    {
      key: 'total',
      act: '第1幕',
      title: 'まずは、\nふたりの家事の総量から',
      lead: '',
      body: (
        <div className="rounded-3xl border border-line bg-card p-8 text-center">
          <Confetti count={16} />
          <p className="text-sm font-bold text-ink-soft">この家は、週にのべ</p>
          <p className="my-3 text-6xl font-bold tracking-tight">
            {data.burden.weeklyOccurrences}
            <span className="ml-1 text-2xl">回</span>
          </p>
          <p className="text-sm font-bold text-ink-soft">
            の家事で回っています({data.burden.countedTasks}種類)
          </p>
          <p className="mt-6 border-t border-line pt-5 text-xs leading-relaxed text-ink-soft">
            相手と比べる前に、まずこの数を。ふたりはこれだけの家事を一緒に支えています。
          </p>
        </div>
      ),
    },
    discoveryStep('A', 'その1'),
    discoveryStep('B', 'その2'),
    {
      key: 'doubles',
      act: '第3幕',
      title: '実は、ふたりとも\nやっていた家事',
      lead: 'ふたりとも「わたしがやっている」と答えた家事。気づかないうちに、交代でやっていたみたいです。',
      body:
        data.doubles.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card p-6 text-center">
            <div className="text-4xl">🗺️</div>
            <p className="mt-3 text-sm font-bold">かぶりゼロ。境界線のはっきりした地図です</p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {data.doubles.map((v, i) => {
              const task = data.tasks.get(v.taskId);
              if (!task) return null;
              return (
                <li
                  key={v.taskId}
                  className="anim-rise flex items-center gap-3 rounded-2xl border border-us/30 bg-us-soft p-4"
                  style={{ animationDelay: `${Math.min(i, 6) * 0.07}s` }}
                >
                  <span className="text-xl">🤝</span>
                  <div>
                    <p className="text-sm font-bold">{task.name}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">{task.frequency}・{task.category}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ),
    },
    {
      key: 'nml',
      act: '第4幕',
      title: 'だれのものでもない\n「無法地帯」',
      lead: 'だれの担当でもなかった家事たち。責任者不在は、どちらのせいでもありません。見つかったこと自体が収穫です。',
      body:
        data.noMansLand.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card p-6 text-center">
            <div className="text-4xl">🏳️</div>
            <p className="mt-3 text-sm font-bold">無法地帯なし。すみずみまで手の届いた地図です</p>
          </div>
        ) : (
          <>
            <ul className="space-y-2.5">
              {data.noMansLand.map((v, i) => {
                const task = data.tasks.get(v.taskId);
                const meta = NML_LABEL[v.kind];
                if (!task || !meta) return null;
                return (
                  <li
                    key={v.taskId}
                    className="anim-rise rounded-2xl border border-line bg-card p-4"
                    style={{ animationDelay: `${Math.min(i, 6) * 0.07}s` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{task.name}</p>
                      <span className="shrink-0 rounded-full bg-nobody-soft px-2.5 py-1 text-[10px] font-bold text-ink-soft">
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-soft">{meta.note}</p>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 rounded-xl bg-nobody-soft p-4 text-xs leading-relaxed text-ink-soft">
              このリストの「引き取り会議」機能はフェーズ2で登場します。今日は「へえ、ここが空白なんだ」まででOKです。
            </p>
          </>
        ),
    },
    {
      key: 'balance',
      act: '第5幕',
      title: 'ふたりの\n支え方のかたち',
      lead: '気にかけ続ける家事ほど重く数えた、支え方の割合です。かたちに正解はありません。',
      body: (
        <div className="rounded-3xl border border-line bg-card p-6">
          <DonutChart
            segments={[
              { label: nicknames.A, value: shares.A, color: COLOR.A },
              { label: nicknames.B, value: shares.B, color: COLOR.B },
              { label: 'ふたりで', value: shares.shared, color: COLOR.shared },
            ]}
          />
          <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-soft">
            「ふたりで」には、共同の家事と、ふたりとも「わたしがやっている」と答えた家事が入っています。
          </p>
        </div>
      ),
    },
  ];

  const cur = steps[step];
  const last = step === steps.length - 1;

  return (
    <Screen>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-bold text-accent">{cur.act}</span>
        <span className="text-xs font-bold text-ink-soft">
          {step + 1} / {steps.length}
        </span>
      </div>
      <h1 className="mb-3 whitespace-pre-line text-2xl font-bold leading-snug" key={cur.key}>
        {cur.title}
      </h1>
      {cur.lead && <p className="mb-5 text-xs leading-relaxed text-ink-soft">{cur.lead}</p>}

      <div className="flex-1">{cur.body}</div>

      <div className="mt-8 space-y-2">
        {last ? (
          <PrimaryButton onClick={() => go('home')}>地図をながめる</PrimaryButton>
        ) : (
          <PrimaryButton onClick={() => setStep(step + 1)}>つぎへ</PrimaryButton>
        )}
        {step > 0 && <GhostButton onClick={() => setStep(step - 1)}>まえにもどる</GhostButton>}
      </div>
    </Screen>
  );
}
