import { describe, expect, it } from 'vitest';
import type { Answer, Claim, Task, VerdictKind } from '../types';
import {
  FIRST_HEARD_MULTIPLIER,
  findDiscoveries,
  findDoubleClaims,
  findNoMansLand,
  judge,
  reconcile,
  toDoerSet,
} from './reconcile';

const ans = (claim: Claim, firstHeard = false): Answer => ({ taskId: 't1', claim, firstHeard });

const task = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  category: '炊事',
  name: 'テスト家事',
  description: '',
  frequency: '毎日',
  cognitiveLoad: 3,
  ...over,
});

describe('toDoerSet: 回答者視点 → 世帯視点の正規化', () => {
  it('ME は回答者自身', () => {
    expect([...toDoerSet('ME', 'A')]).toEqual(['A']);
    expect([...toDoerSet('ME', 'B')]).toEqual(['B']);
  });
  it('PARTNER は相手', () => {
    expect([...toDoerSet('PARTNER', 'A')]).toEqual(['B']);
    expect([...toDoerSet('PARTNER', 'B')]).toEqual(['A']);
  });
  it('BOTH は両者、NOBODY/SKIP は空集合', () => {
    expect(toDoerSet('BOTH', 'A').size).toBe(2);
    expect(toDoerSet('NOBODY', 'A').size).toBe(0);
    expect(toDoerSet('SKIP', 'B').size).toBe(0);
  });
});

describe('judge: 16通りマトリクス(フェーズ0 §6.2)', () => {
  // [Aの回答, Bの回答, 期待判定, 期待担い手]
  const matrix: Array<[Claim, Claim, VerdictKind, string[]]> = [
    ['ME', 'ME', 'DOUBLE_CLAIM', ['A', 'B']],
    ['ME', 'PARTNER', 'AGREED', ['A']],
    ['ME', 'BOTH', 'OVERLAP_MILD', ['A', 'B']],
    ['ME', 'NOBODY', 'HIDDEN_A', ['A']],
    ['PARTNER', 'ME', 'AGREED', ['B']],
    ['PARTNER', 'PARTNER', 'PHANTOM', ['A', 'B']],
    ['PARTNER', 'BOTH', 'OVERLAP_MILD', ['A', 'B']],
    ['PARTNER', 'NOBODY', 'GAP_SOFT', ['B']],
    ['BOTH', 'ME', 'OVERLAP_MILD', ['A', 'B']],
    ['BOTH', 'PARTNER', 'OVERLAP_MILD', ['A', 'B']],
    ['BOTH', 'BOTH', 'AGREED', ['A', 'B']],
    ['BOTH', 'NOBODY', 'GAP_MEDIUM', ['A', 'B']],
    ['NOBODY', 'ME', 'HIDDEN_B', ['B']],
    ['NOBODY', 'PARTNER', 'GAP_SOFT', ['A']],
    ['NOBODY', 'BOTH', 'GAP_MEDIUM', ['A', 'B']],
    ['NOBODY', 'NOBODY', 'NO_MANS_LAND', []],
  ];

  it.each(matrix)('A=%s, B=%s → %s', (a, b, kind, doers) => {
    const v = judge('t1', ans(a), ans(b));
    expect(v.kind).toBe(kind);
    expect(v.doers).toEqual(doers);
  });
});

describe('judge: エッジケース', () => {
  it('片方が未回答なら UNANSWERED', () => {
    expect(judge('t1', ans('ME'), undefined).kind).toBe('UNANSWERED');
    expect(judge('t1', undefined, ans('ME')).kind).toBe('UNANSWERED');
    expect(judge('t1', undefined, undefined).kind).toBe('UNANSWERED');
  });
  it('どちらかが SKIP なら SKIPPED(突合対象外)', () => {
    expect(judge('t1', ans('SKIP'), ans('ME')).kind).toBe('SKIPPED');
    expect(judge('t1', ans('ME'), ans('SKIP')).kind).toBe('SKIPPED');
    expect(judge('t1', ans('SKIP'), ans('SKIP')).kind).toBe('SKIPPED');
  });
  it('初耳フラグは判定結果に引き継がれる', () => {
    const v = judge('t1', ans('NOBODY', true), ans('ME'));
    expect(v.kind).toBe('HIDDEN_B');
    expect(v.firstHeardBy).toEqual(['A']);
  });
});

describe('reconcile: 世帯全体の突合', () => {
  it('カスタム項目が片方のデッキにしか無い場合は UNANSWERED になる', () => {
    const a = new Map([['custom-1', { taskId: 'custom-1', claim: 'ME' as Claim }]]);
    const b = new Map<string, Answer>();
    const verdicts = reconcile(['custom-1'], a, b);
    expect(verdicts[0].kind).toBe('UNANSWERED');
  });
});

describe('findDiscoveries: 知らなかった家事(フェーズ0 §6.3)', () => {
  const tasks = new Map([['t1', task()]]);

  it('相手が「わたし」、自分が「誰も」→ 発見になる', () => {
    const a = new Map([['t1', ans('NOBODY')]]);
    const b = new Map([['t1', ans('ME')]]);
    const found = findDiscoveries(tasks, a, b, 'A');
    expect(found).toHaveLength(1);
    expect(found[0].doer).toBe('B');
    expect(found[0].score).toBe(3 * 30); // 重み3 × 毎日30
  });

  it('初耳フラグでスコアが2倍になる', () => {
    const a = new Map([['t1', ans('NOBODY', true)]]);
    const b = new Map([['t1', ans('ME')]]);
    const found = findDiscoveries(tasks, a, b, 'A');
    expect(found[0].firstHeard).toBe(true);
    expect(found[0].score).toBe(3 * 30 * FIRST_HEARD_MULTIPLIER);
  });

  it('自分が相手の担当と認識済み(PARTNER)なら発見ではない', () => {
    const a = new Map([['t1', ans('PARTNER')]]);
    const b = new Map([['t1', ans('ME')]]);
    expect(findDiscoveries(tasks, a, b, 'A')).toHaveLength(0);
  });

  it('自分がBOTHと認識していれば相手の関与は既知 → 発見ではない', () => {
    const a = new Map([['t1', ans('BOTH')]]);
    const b = new Map([['t1', ans('ME')]]);
    expect(findDiscoveries(tasks, a, b, 'A')).toHaveLength(0);
  });

  it('相手がBOTH回答でも、自分が相手の関与を知らなければ発見になる', () => {
    const a = new Map([['t1', ans('ME')]]);
    const b = new Map([['t1', ans('BOTH')]]);
    const found = findDiscoveries(tasks, a, b, 'A');
    expect(found).toHaveLength(1);
  });

  it('SKIP・未回答は発見にならない', () => {
    const a = new Map([['t1', ans('SKIP')]]);
    const b = new Map([['t1', ans('ME')]]);
    expect(findDiscoveries(tasks, a, b, 'A')).toHaveLength(0);
    expect(findDiscoveries(tasks, new Map(), b, 'A')).toHaveLength(0);
  });

  it('スコア降順に並ぶ(初耳が上位に昇格する)', () => {
    const tasks2 = new Map([
      ['heavy', task({ id: 'heavy', frequency: '毎日', cognitiveLoad: 3 })], // 90
      ['light', task({ id: 'light', frequency: '月次', cognitiveLoad: 1 })], // 1 → 初耳で2
      ['mid', task({ id: 'mid', frequency: '週次', cognitiveLoad: 2 })], // 8.6
    ]);
    const a = new Map([
      ['heavy', { taskId: 'heavy', claim: 'NOBODY' as Claim }],
      ['light', { taskId: 'light', claim: 'NOBODY' as Claim, firstHeard: true }],
      ['mid', { taskId: 'mid', claim: 'NOBODY' as Claim }],
    ]);
    const b = new Map([
      ['heavy', { taskId: 'heavy', claim: 'ME' as Claim }],
      ['light', { taskId: 'light', claim: 'ME' as Claim }],
      ['mid', { taskId: 'mid', claim: 'ME' as Claim }],
    ]);
    const found = findDiscoveries(tasks2, a, b, 'A');
    expect(found.map((d) => d.taskId)).toEqual(['heavy', 'mid', 'light']);
  });
});

describe('findNoMansLand / findDoubleClaims', () => {
  it('無法地帯は NO_MANS_LAND → PHANTOM → GAP_SOFT の順', () => {
    const verdicts = [
      judge('gap', ans('PARTNER'), ans('NOBODY')),
      judge('phantom', ans('PARTNER'), ans('PARTNER')),
      judge('nml', ans('NOBODY'), ans('NOBODY')),
      judge('agreed', ans('ME'), ans('PARTNER')),
    ];
    expect(findNoMansLand(verdicts).map((v) => v.taskId)).toEqual(['nml', 'phantom', 'gap']);
  });
  it('ダブル担当の抽出', () => {
    const verdicts = [judge('d', ans('ME'), ans('ME')), judge('x', ans('ME'), ans('PARTNER'))];
    expect(findDoubleClaims(verdicts).map((v) => v.taskId)).toEqual(['d']);
  });
});
