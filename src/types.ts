/** 家事カテゴリ */
export type Category = '炊事' | '洗濯' | '掃除' | '育児' | '管理' | '社会';

/** 発生頻度 */
export type Frequency = '毎日' | '週次' | '月次' | '不定期';

/** デッキ絞り込み条件タグ(家庭プロフィールのフラグに対応) */
export type ConditionTag =
  | 'hasBaby' // 0〜2歳の子どもがいる
  | 'hasPreschooler' // 3〜6歳(未就学)の子どもがいる
  | 'hasSchoolKid' // 小学生以上の子どもがいる
  | 'hasChild' // 子どもがいる(年齢問わず)
  | 'hasCar'
  | 'hasGardenOrPlants'
  | 'hasPet'
  | 'isHouse' // 戸建て
  | 'isApartment'; // 集合住宅

/** 家事タスク(JSON外部化されるDBの1項目) */
export interface Task {
  id: string;
  category: Category;
  name: string;
  description: string;
  frequency: Frequency;
  /** 認知負荷重み: 1=体を動かせば終わる / 2=段取り・判断を含む / 3=気にかけ続ける */
  cognitiveLoad: 1 | 2 | 3;
  tags?: string[];
  /** 空なら全世帯に出題。非空なら いずれかのフラグが真の世帯にのみ出題 */
  conditions?: ConditionTag[];
}

/** 家庭プロフィール(デッキ絞り込みにのみ使う。個人特定情報は持たない) */
export interface HouseholdProfile {
  childBands: Array<'baby' | 'preschooler' | 'schoolKid'>;
  housing: 'apartment' | 'house';
  hasCar: boolean;
  hasGardenOrPlants: boolean;
  hasPet: boolean;
}

/** 仕分けの回答(回答者視点) */
export type Claim = 'ME' | 'PARTNER' | 'BOTH' | 'NOBODY' | 'SKIP';

export interface Answer {
  taskId: string;
  claim: Claim;
  /** 「この家事、初耳」フラグ(NOBODY にのみ付く) */
  firstHeard?: boolean;
}

/** 世帯内のパートナー識別(1台交互モードでは先攻=A、後攻=B) */
export type PartnerId = 'A' | 'B';

/** 突合判定の類型 */
export type VerdictKind =
  | 'AGREED' // 認識一致(単独担当・共同・誰も、いずれも)
  | 'DOUBLE_CLAIM' // 両者「わたしがやっている」
  | 'PHANTOM' // 両者「相手がやっている」= お見合い
  | 'HIDDEN_A' // Aの見えない貢献(Bの死角)
  | 'HIDDEN_B' // Bの見えない貢献(Aの死角)
  | 'OVERLAP_MILD' // 軽度ズレ(片方がBOTH認識など)
  | 'GAP_SOFT' // 潜在無法地帯(相手がやってると思っていたが実態なし)
  | 'GAP_MEDIUM' // 中度ズレ(BOTH vs NOBODY)
  | 'NO_MANS_LAND' // 両者「誰もやっていない」= 無法地帯
  | 'SKIPPED' // どちらかが「うちには無い」→ 突合対象外
  | 'UNANSWERED'; // 片方が未回答 → 突合対象外

/** 1項目の突合結果 */
export interface Verdict {
  taskId: string;
  kind: VerdictKind;
  /** 世帯視点の担い手集合(A/Bの認識の和集合。SKIPPED/UNANSWEREDでは空) */
  doers: PartnerId[];
  /** 初耳フラグ(どちらが初耳だったか) */
  firstHeardBy: PartnerId[];
}

/** 閲覧者にとっての「知らなかった家事」1件 */
export interface Discovery {
  taskId: string;
  /** 発見した側(=知らなかった側) */
  viewer: PartnerId;
  /** 実は担っていた側 */
  doer: PartnerId;
  firstHeard: boolean;
  score: number;
}

/** 負担集計の結果 */
export interface BurdenSummary {
  /** 認知負荷加重の負担量 */
  weighted: { A: number; B: number; shared: number; total: number };
  /** 週あたりのべ家事回数(第1幕「ふたりの家事総量」用) */
  weeklyOccurrences: number;
  /** 集計対象の項目数 */
  countedTasks: number;
}

/** 季節イベント(フェーズ3で使用。スキーマのみ先行定義) */
export interface SeasonEvent {
  id: string;
  name: string;
  taskIds: string[];
  window: { startMonth: number; startDay: number; endMonth: number; endDay: number };
  recurrence: 'yearly';
}
