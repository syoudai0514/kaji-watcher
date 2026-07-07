import { describe, expect, it } from 'vitest';
import type { Answer, Claim, Task } from '../types';
import { aggregateBurden, burdenShares, tasksOf } from './aggregate';
import { judge, reconcile } from './reconcile';

const task = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  category: '炊事',
  name: id,
  description: '',
  frequency: '毎日',
  cognitiveLoad: 1,
  ...over,
});

const ans = (taskId: string, claim: Claim): Answer => ({ taskId, claim });

describe('aggregateBurden(フェーズ0 §6.4)', () => {
  it('単独担当は全量がその人に付く', () => {
    const tasks = new Map([['t1', task('t1', { cognitiveLoad: 2, frequency: '週次' })]]);
    const verdicts = [judge('t1', ans('t1', 'ME'), ans('t1', 'PARTNER'))];
    const s = aggregateBurden(tasks, verdicts);
    expect(s.weighted.A).toBeCloseTo(2 * 4.3);
    expect(s.weighted.B).toBe(0);
    expect(s.weighted.shared).toBe(0);
  });

  it('BOTH合意・DOUBLE_CLAIM・ズレ項目は共同(shared)に入る', () => {
    const tasks = new Map([
      ['both', task('both')],
      ['double', task('double')],
      ['overlap', task('overlap')],
    ]);
    const verdicts = [
      judge('both', ans('both', 'BOTH'), ans('both', 'BOTH')),
      judge('double', ans('double', 'ME'), ans('double', 'ME')),
      judge('overlap', ans('overlap', 'ME'), ans('overlap', 'BOTH')),
    ];
    const s = aggregateBurden(tasks, verdicts);
    expect(s.weighted.A).toBe(0);
    expect(s.weighted.B).toBe(0);
    expect(s.weighted.shared).toBeCloseTo(3 * 30);
  });

  it('不変条件: A + B + shared + 無法地帯 = total', () => {
    const tasks = new Map([
      ['a1', task('a1', { cognitiveLoad: 3 })],
      ['b1', task('b1', { frequency: '週次' })],
      ['sh', task('sh', { cognitiveLoad: 2 })],
      ['nml', task('nml', { frequency: '月次' })],
    ]);
    const verdicts = [
      judge('a1', ans('a1', 'ME'), ans('a1', 'PARTNER')),
      judge('b1', ans('b1', 'PARTNER'), ans('b1', 'ME')),
      judge('sh', ans('sh', 'BOTH'), ans('sh', 'BOTH')),
      judge('nml', ans('nml', 'NOBODY'), ans('nml', 'NOBODY')),
    ];
    const s = aggregateBurden(tasks, verdicts);
    const nmlLoad = 1 * 1; // 月次 × 重み1
    expect(s.weighted.A + s.weighted.B + s.weighted.shared + nmlLoad).toBeCloseTo(s.weighted.total);
    expect(s.countedTasks).toBe(4);
  });

  it('SKIPPED・UNANSWERED は総量にも数えない', () => {
    const tasks = new Map([
      ['sk', task('sk')],
      ['un', task('un')],
    ]);
    const verdicts = reconcile(
      ['sk', 'un'],
      new Map([['sk', ans('sk', 'SKIP')]]),
      new Map([['sk', ans('sk', 'ME')]]),
    );
    const s = aggregateBurden(tasks, verdicts);
    expect(s.weighted.total).toBe(0);
    expect(s.countedTasks).toBe(0);
    expect(s.weeklyOccurrences).toBe(0);
  });

  it('週あたりのべ回数を概算する(第1幕用)', () => {
    const tasks = new Map([
      ['d', task('d')], // 毎日 = 7
      ['w', task('w', { frequency: '週次' })], // 1
    ]);
    const verdicts = [
      judge('d', ans('d', 'ME'), ans('d', 'PARTNER')),
      judge('w', ans('w', 'PARTNER'), ans('w', 'ME')),
    ];
    expect(aggregateBurden(tasks, verdicts).weeklyOccurrences).toBe(8);
  });
});

describe('burdenShares: 円グラフ用の3分割', () => {
  it('割合の合計は1になる', () => {
    const tasks = new Map([
      ['a1', task('a1')],
      ['b1', task('b1')],
      ['sh', task('sh')],
    ]);
    const verdicts = [
      judge('a1', ans('a1', 'ME'), ans('a1', 'PARTNER')),
      judge('b1', ans('b1', 'PARTNER'), ans('b1', 'ME')),
      judge('sh', ans('sh', 'BOTH'), ans('sh', 'BOTH')),
    ];
    const shares = burdenShares(aggregateBurden(tasks, verdicts));
    expect(shares.A + shares.B + shares.shared).toBeCloseTo(1);
  });

  it('回答が無いときは0で割らない', () => {
    const shares = burdenShares(aggregateBurden(new Map(), []));
    expect(shares).toEqual({ A: 0, B: 0, shared: 0 });
  });
});

describe('tasksOf', () => {
  it('担い手集合に含まれる項目を返す', () => {
    const verdicts = [
      judge('mine', ans('mine', 'ME'), ans('mine', 'PARTNER')),
      judge('ours', ans('ours', 'BOTH'), ans('ours', 'BOTH')),
      judge('theirs', ans('theirs', 'PARTNER'), ans('theirs', 'ME')),
    ];
    expect(tasksOf(verdicts, 'A')).toEqual(['mine', 'ours']);
    expect(tasksOf(verdicts, 'B')).toEqual(['ours', 'theirs']);
  });
});
