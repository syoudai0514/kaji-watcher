import type { Category, ConditionTag, HouseholdProfile, Task } from '../types';
import { FREQUENCY_COEF } from './frequency';

/** 仕分けセッションのテンポを守るためのデッキ上限(フェーズ0 §4.2) */
export const DECK_MAX = 120;

/** カテゴリの章の順序(生活動線順: 具体的な家事 → 目に見えにくい家事) */
export const CATEGORY_ORDER: Category[] = ['炊事', '洗濯', '掃除', '育児', '管理', '社会'];

/** 家庭プロフィールから条件フラグを導出する */
export function profileFlags(profile: HouseholdProfile): Set<ConditionTag> {
  const flags = new Set<ConditionTag>();
  if (profile.childBands.includes('baby')) flags.add('hasBaby');
  if (profile.childBands.includes('preschooler')) flags.add('hasPreschooler');
  if (profile.childBands.includes('schoolKid')) flags.add('hasSchoolKid');
  if (profile.childBands.length > 0) flags.add('hasChild');
  if (profile.hasCar) flags.add('hasCar');
  if (profile.hasGardenOrPlants) flags.add('hasGardenOrPlants');
  if (profile.hasPet) flags.add('hasPet');
  flags.add(profile.housing === 'house' ? 'isHouse' : 'isApartment');
  return flags;
}

/**
 * デッキ生成: 条件で絞り込み、上限を超える場合は負担量の小さい項目から間引く。
 * - conditions が空 → 全世帯に出題
 * - conditions が非空 → いずれかのフラグが真の世帯にのみ出題
 * - 間引きは全体で負担量(認知負荷×頻度係数)昇順。カテゴリの章順は維持する。
 */
export function buildDeck(allTasks: Task[], profile: HouseholdProfile, max = DECK_MAX): Task[] {
  const flags = profileFlags(profile);
  const eligible = allTasks.filter(
    (t) => !t.conditions || t.conditions.length === 0 || t.conditions.some((c) => flags.has(c)),
  );

  let picked = eligible;
  if (eligible.length > max) {
    const dropCount = eligible.length - max;
    const byLoadAsc = [...eligible].sort(
      (x, y) =>
        x.cognitiveLoad * FREQUENCY_COEF[x.frequency] - y.cognitiveLoad * FREQUENCY_COEF[y.frequency],
    );
    const dropped = new Set(byLoadAsc.slice(0, dropCount).map((t) => t.id));
    picked = eligible.filter((t) => !dropped.has(t.id));
  }

  return [...picked].sort((x, y) => {
    const c = CATEGORY_ORDER.indexOf(x.category) - CATEGORY_ORDER.indexOf(y.category);
    if (c !== 0) return c;
    return x.id.localeCompare(y.id);
  });
}
