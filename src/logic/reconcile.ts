import type { Answer, Claim, Discovery, PartnerId, Task, Verdict, VerdictKind } from '../types';
import { FREQUENCY_COEF } from './frequency';

/** 初耳フラグによる発見スコアの倍率(フェーズ0 §6.3) */
export const FIRST_HEARD_MULTIPLIER = 2.0;

const other = (p: PartnerId): PartnerId => (p === 'A' ? 'B' : 'A');

/** 回答者視点の回答を、世帯視点の「担い手集合」に正規化する(フェーズ0 §6.1) */
export function toDoerSet(claim: Claim, respondent: PartnerId): Set<PartnerId> {
  switch (claim) {
    case 'ME':
      return new Set([respondent]);
    case 'PARTNER':
      return new Set([other(respondent)]);
    case 'BOTH':
      return new Set(['A', 'B']);
    case 'NOBODY':
    case 'SKIP':
      return new Set();
  }
}

/**
 * 1項目の突合判定(フェーズ0 §6.2 の16通りマトリクス)。
 * a = Aの回答, b = Bの回答。どちらかが SKIP/未回答なら突合対象外。
 */
export function judge(taskId: string, a: Answer | undefined, b: Answer | undefined): Verdict {
  const firstHeardBy: PartnerId[] = [];
  if (a?.firstHeard) firstHeardBy.push('A');
  if (b?.firstHeard) firstHeardBy.push('B');

  if (!a || !b) {
    return { taskId, kind: 'UNANSWERED', doers: [], firstHeardBy };
  }
  if (a.claim === 'SKIP' || b.claim === 'SKIP') {
    return { taskId, kind: 'SKIPPED', doers: [], firstHeardBy };
  }

  const setA = toDoerSet(a.claim, 'A');
  const setB = toDoerSet(b.claim, 'B');
  const union = new Set<PartnerId>([...setA, ...setB]);
  const doers = (['A', 'B'] as PartnerId[]).filter((p) => union.has(p));

  const kind = classify(a.claim, b.claim);
  return { taskId, kind, doers, firstHeardBy };
}

function classify(a: Claim, b: Claim): VerdictKind {
  // 認識一致(担い手集合が同一)
  if (
    (a === 'ME' && b === 'PARTNER') ||
    (a === 'PARTNER' && b === 'ME') ||
    (a === 'BOTH' && b === 'BOTH') ||
    (a === 'NOBODY' && b === 'NOBODY')
  ) {
    return a === 'NOBODY' ? 'NO_MANS_LAND' : 'AGREED';
  }
  if (a === 'ME' && b === 'ME') return 'DOUBLE_CLAIM';
  if (a === 'PARTNER' && b === 'PARTNER') return 'PHANTOM';
  if (a === 'ME' && b === 'NOBODY') return 'HIDDEN_A';
  if (a === 'NOBODY' && b === 'ME') return 'HIDDEN_B';
  if (a === 'PARTNER' && b === 'NOBODY') return 'GAP_SOFT'; // Aは「Bがやってる」と思うがBは「誰も」
  if (a === 'NOBODY' && b === 'PARTNER') return 'GAP_SOFT'; // Bは「Aがやってる」と思うがAは「誰も」
  if (a === 'BOTH' && b === 'NOBODY') return 'GAP_MEDIUM';
  if (a === 'NOBODY' && b === 'BOTH') return 'GAP_MEDIUM';
  // 残り: 片方が BOTH、もう片方が ME/PARTNER の4通り
  return 'OVERLAP_MILD';
}

/** 世帯全体の突合。回答マップは taskId → Answer */
export function reconcile(
  taskIds: string[],
  answersA: Map<string, Answer>,
  answersB: Map<string, Answer>,
): Verdict[] {
  return taskIds.map((id) => judge(id, answersA.get(id), answersB.get(id)));
}

/**
 * 閲覧者 viewer にとっての「知らなかった家事」(フェーズ0 §6.3)。
 * 定義: 相手の回答の担い手集合に相手が含まれ、かつ自分の回答の担い手集合に相手が含まれない項目。
 */
export function findDiscoveries(
  tasks: Map<string, Task>,
  answersA: Map<string, Answer>,
  answersB: Map<string, Answer>,
  viewer: PartnerId,
): Discovery[] {
  const partner = other(viewer);
  const myAnswers = viewer === 'A' ? answersA : answersB;
  const partnerAnswers = viewer === 'A' ? answersB : answersA;

  const result: Discovery[] = [];
  for (const [taskId, partnerAnswer] of partnerAnswers) {
    const myAnswer = myAnswers.get(taskId);
    if (!myAnswer) continue; // 未回答項目は突合対象外
    if (myAnswer.claim === 'SKIP' || partnerAnswer.claim === 'SKIP') continue;

    const partnerSet = toDoerSet(partnerAnswer.claim, partner);
    const mySet = toDoerSet(myAnswer.claim, viewer);
    if (!partnerSet.has(partner) || mySet.has(partner)) continue;

    const task = tasks.get(taskId);
    if (!task) continue;

    const firstHeard = myAnswer.firstHeard === true;
    result.push({
      taskId,
      viewer,
      doer: partner,
      firstHeard,
      score:
        task.cognitiveLoad *
        FREQUENCY_COEF[task.frequency] *
        (firstHeard ? FIRST_HEARD_MULTIPLIER : 1),
    });
  }
  return result.sort((x, y) => y.score - x.score);
}

/** 無法地帯リスト: NO_MANS_LAND(確定) + PHANTOM(お見合い) + GAP_SOFT(潜在) */
export function findNoMansLand(verdicts: Verdict[]): Verdict[] {
  const order: Partial<Record<VerdictKind, number>> = {
    NO_MANS_LAND: 0,
    PHANTOM: 1,
    GAP_SOFT: 2,
  };
  return verdicts
    .filter((v) => v.kind in order)
    .sort((x, y) => (order[x.kind] ?? 9) - (order[y.kind] ?? 9));
}

/** 両者「わたしがやっている」= 実はふたりともやっていた家事(第3幕) */
export function findDoubleClaims(verdicts: Verdict[]): Verdict[] {
  return verdicts.filter((v) => v.kind === 'DOUBLE_CLAIM');
}
