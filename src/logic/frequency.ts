import type { Frequency } from '../types';

/**
 * 頻度係数: 月あたり発生回数の近似。
 * 発見ランキングと負担集計の両方で使う(フェーズ0 §6.3)。
 */
export const FREQUENCY_COEF: Record<Frequency, number> = {
  毎日: 30,
  週次: 4.3,
  月次: 1,
  不定期: 0.5,
};

/** 週あたり発生回数の近似(第1幕「ふたりの家事総量」用) */
export const WEEKLY_COEF: Record<Frequency, number> = {
  毎日: 7,
  週次: 1,
  月次: 0.25,
  不定期: 0.1,
};
