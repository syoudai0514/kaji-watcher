import { describe, expect, it } from 'vitest';
import rawTasks from '../data/tasks.json';
import type { HouseholdProfile, Task } from '../types';
import { buildDeck, CATEGORY_ORDER, DECK_MAX, profileFlags } from './deck';

const allTasks = rawTasks as Task[];

const profile = (over: Partial<HouseholdProfile> = {}): HouseholdProfile => ({
  childBands: ['preschooler'],
  housing: 'apartment',
  hasCar: false,
  hasGardenOrPlants: false,
  hasPet: false,
  ...over,
});

describe('家事データベースの健全性', () => {
  it('200項目以上ある', () => {
    expect(allTasks.length).toBeGreaterThanOrEqual(200);
  });
  it('idが一意である', () => {
    expect(new Set(allTasks.map((t) => t.id)).size).toBe(allTasks.length);
  });
  it('全項目がスキーマを満たす', () => {
    for (const t of allTasks) {
      expect(CATEGORY_ORDER).toContain(t.category);
      expect(['毎日', '週次', '月次', '不定期']).toContain(t.frequency);
      expect([1, 2, 3]).toContain(t.cognitiveLoad);
      expect(t.name.length).toBeGreaterThan(0);
    }
  });
});

describe('profileFlags', () => {
  it('子どもの年齢帯から hasChild を導出する', () => {
    const flags = profileFlags(profile({ childBands: ['baby'] }));
    expect(flags.has('hasBaby')).toBe(true);
    expect(flags.has('hasChild')).toBe(true);
    expect(flags.has('hasSchoolKid')).toBe(false);
  });
  it('子どもがいなければ hasChild は付かない', () => {
    expect(profileFlags(profile({ childBands: [] })).has('hasChild')).toBe(false);
  });
});

describe('buildDeck(フェーズ0 §4.2)', () => {
  it('デッキは上限以内に収まる', () => {
    const deck = buildDeck(allTasks, profile({ childBands: ['baby', 'preschooler', 'schoolKid'], hasCar: true, hasPet: true, hasGardenOrPlants: true }));
    expect(deck.length).toBeLessThanOrEqual(DECK_MAX);
    expect(deck.length).toBeGreaterThanOrEqual(80);
  });

  it('条件に合わない項目は出題されない(車なし世帯に洗車は出ない)', () => {
    const deck = buildDeck(allTasks, profile({ hasCar: false }));
    expect(deck.find((t) => t.id === 'clean-035')).toBeUndefined();
  });

  it('条件に合う項目は候補に入る(乳児がいれば夜間対応が出る)', () => {
    const deck = buildDeck(allTasks, profile({ childBands: ['baby'] }));
    expect(deck.find((t) => t.id === 'care-019')).toBeDefined();
  });

  it('間引きは負担量の小さい項目から(重み3×毎日の項目は生き残る)', () => {
    const deck = buildDeck(
      allTasks,
      profile({ childBands: ['baby', 'preschooler', 'schoolKid'], hasCar: true, hasPet: true, hasGardenOrPlants: true }),
    );
    expect(deck.find((t) => t.id === 'cook-001')).toBeDefined(); // 献立を考える
    expect(deck.find((t) => t.id === 'admin-015')).toBeDefined(); // カレンダー管理
  });

  it('カテゴリの章順が維持される', () => {
    const deck = buildDeck(allTasks, profile());
    const indices = deck.map((t) => CATEGORY_ORDER.indexOf(t.category));
    for (let i = 1; i < indices.length; i++) {
      expect(indices[i]).toBeGreaterThanOrEqual(indices[i - 1]);
    }
  });

  it('カスタム上限を渡せる', () => {
    const deck = buildDeck(allTasks, profile(), 50);
    expect(deck.length).toBe(50);
  });
});
