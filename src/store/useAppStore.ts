import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import rawTasks from '../data/tasks.json';
import { buildDeck } from '../logic/deck';
import type { Answer, HouseholdProfile, PartnerId, Task } from '../types';

export type Screen =
  | 'welcome'
  | 'profile'
  | 'home'
  | 'sessionIntro' // セッション開始前(よび名・効果音の確認)
  | 'session' // スワイプ仕分け
  | 'handoff' // 交代パス画面(1台交互モード)
  | 'results'
  | 'settings';

export const BUILT_IN_TASKS = rawTasks as Task[];

interface AppState {
  screen: Screen;
  profile: HouseholdProfile | null;
  customTasks: Task[];
  deckIds: string[];
  nicknames: Record<PartnerId, string>;
  soundOn: boolean;
  /** 回答: パートナー別 taskId → Answer */
  answers: Record<PartnerId, Record<string, Answer>>;
  session: {
    current: PartnerId | null;
    index: number;
    completed: Record<PartnerId, boolean>;
  };

  // actions
  go: (screen: Screen) => void;
  completeProfile: (profile: HouseholdProfile) => void;
  setNickname: (p: PartnerId, name: string) => void;
  setSoundOn: (on: boolean) => void;
  startSession: (p: PartnerId) => void;
  answerCurrent: (answer: Answer) => void;
  undoLast: () => void;
  addCustomTask: (task: Omit<Task, 'id'>) => void;
  removeCustomTask: (id: string) => void;
  resetAll: () => void;
  resetSorting: () => void;
}

export function allTasksOf(state: Pick<AppState, 'customTasks'>): Task[] {
  return [...BUILT_IN_TASKS, ...state.customTasks];
}

export function taskMapOf(state: Pick<AppState, 'customTasks'>): Map<string, Task> {
  return new Map(allTasksOf(state).map((t) => [t.id, t]));
}

const initial = {
  screen: 'welcome' as Screen,
  profile: null,
  customTasks: [] as Task[],
  deckIds: [] as string[],
  nicknames: { A: 'さきの人', B: 'あとの人' } as Record<PartnerId, string>,
  soundOn: true,
  answers: { A: {}, B: {} } as Record<PartnerId, Record<string, Answer>>,
  session: { current: null, index: 0, completed: { A: false, B: false } } as AppState['session'],
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initial,

      go: (screen) => set({ screen }),

      completeProfile: (profile) => {
        const deck = buildDeck(allTasksOf(get()), profile);
        const customIds = get().customTasks.map((t) => t.id);
        // カスタム家事は絞り込み対象外として必ずデッキに含める
        const ids = [...new Set([...deck.map((t) => t.id), ...customIds])];
        set({ profile, deckIds: ids, screen: 'home' });
      },

      setNickname: (p, name) =>
        set((s) => ({ nicknames: { ...s.nicknames, [p]: name || s.nicknames[p] } })),

      setSoundOn: (on) => set({ soundOn: on }),

      startSession: (p) =>
        set((s) => ({
          screen: 'session',
          session: { ...s.session, current: p, index: 0 },
          answers: { ...s.answers, [p]: {} },
        })),

      answerCurrent: (answer) => {
        const { session, answers, deckIds } = get();
        const p = session.current;
        if (!p) return;
        const nextIndex = session.index + 1;
        const done = nextIndex >= deckIds.length;
        set({
          answers: { ...answers, [p]: { ...answers[p], [answer.taskId]: answer } },
          session: {
            current: done ? null : p,
            index: done ? 0 : nextIndex,
            completed: { ...session.completed, [p]: done ? true : session.completed[p] },
          },
          screen: done ? (p === 'A' ? 'handoff' : 'results') : 'session',
        });
      },

      undoLast: () => {
        const { session, answers, deckIds } = get();
        const p = session.current;
        if (!p || session.index === 0) return;
        const prevIndex = session.index - 1;
        const prevTaskId = deckIds[prevIndex];
        const nextAnswers = { ...answers[p] };
        delete nextAnswers[prevTaskId];
        set({
          answers: { ...answers, [p]: nextAnswers },
          session: { ...session, index: prevIndex },
        });
      },

      addCustomTask: (task) => {
        const id = `custom-${Date.now().toString(36)}`;
        const full: Task = { ...task, id };
        set((s) => ({
          customTasks: [...s.customTasks, full],
          deckIds: s.deckIds.length > 0 ? [...s.deckIds, id] : s.deckIds,
        }));
      },

      removeCustomTask: (id) =>
        set((s) => ({
          customTasks: s.customTasks.filter((t) => t.id !== id),
          deckIds: s.deckIds.filter((d) => d !== id),
        })),

      resetAll: () => set({ ...initial }),

      resetSorting: () =>
        set({
          answers: { A: {}, B: {} },
          session: { current: null, index: 0, completed: { A: false, B: false } },
          screen: 'home',
        }),
    }),
    { name: 'kaji-no-chizu' },
  ),
);
