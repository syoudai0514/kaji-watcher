import type { BurdenSummary, PartnerId, Task, Verdict } from '../types';
import { FREQUENCY_COEF, WEEKLY_COEF } from './frequency';

/**
 * 負担集計(フェーズ0 §6.4)。
 * 按分率: 単独担当=1.0 / BOTH合意・DOUBLE_CLAIM=0.5ずつ / ズレ項目=担い手和集合で均等按分。
 * 担い手集合ベースなので、判定類型に関わらず doers の人数で均等按分すれば同じ結果になる。
 * 不変条件: A + B + shared == total(集計対象項目の負担量合計)。
 */
export function aggregateBurden(tasks: Map<string, Task>, verdicts: Verdict[]): BurdenSummary {
  let a = 0;
  let b = 0;
  let shared = 0;
  let total = 0;
  let weekly = 0;
  let counted = 0;

  for (const v of verdicts) {
    if (v.kind === 'SKIPPED' || v.kind === 'UNANSWERED') continue;
    const task = tasks.get(v.taskId);
    if (!task) continue;

    counted += 1;
    const load = task.cognitiveLoad * FREQUENCY_COEF[task.frequency];

    if (v.doers.length === 0) {
      // 無法地帯: 誰の負担でもないが、家の総量には数える
      total += load;
      weekly += WEEKLY_COEF[task.frequency];
      continue;
    }

    total += load;
    weekly += WEEKLY_COEF[task.frequency];

    if (v.doers.length === 2) {
      shared += load;
    } else if (v.doers[0] === 'A') {
      a += load;
    } else {
      b += load;
    }
  }

  return {
    weighted: { A: a, B: b, shared, total },
    weeklyOccurrences: Math.round(weekly),
    countedTasks: counted,
  };
}

/** 円グラフ用の割合(共同分は独立領域として3分割。フェーズ0 §6.4) */
export function burdenShares(summary: BurdenSummary): { A: number; B: number; shared: number } {
  const assigned = summary.weighted.A + summary.weighted.B + summary.weighted.shared;
  if (assigned <= 0) return { A: 0, B: 0, shared: 0 };
  return {
    A: summary.weighted.A / assigned,
    B: summary.weighted.B / assigned,
    shared: summary.weighted.shared / assigned,
  };
}

/** 各自の担当項目リスト(担い手集合に含まれる項目) */
export function tasksOf(verdicts: Verdict[], who: PartnerId): string[] {
  return verdicts.filter((v) => v.doers.includes(who)).map((v) => v.taskId);
}
