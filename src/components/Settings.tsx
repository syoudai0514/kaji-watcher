import { useState } from 'react';
import { CATEGORY_ORDER } from '../logic/deck';
import { useAppStore } from '../store/useAppStore';
import type { Category, Frequency } from '../types';
import { GhostButton, PrimaryButton, Screen } from './ui';

export function Settings() {
  const go = useAppStore((s) => s.go);
  const customTasks = useAppStore((s) => s.customTasks);
  const addCustomTask = useAppStore((s) => s.addCustomTask);
  const removeCustomTask = useAppStore((s) => s.removeCustomTask);
  const soundOn = useAppStore((s) => s.soundOn);
  const setSoundOn = useAppStore((s) => s.setSoundOn);
  const resetAll = useAppStore((s) => s.resetAll);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('管理');
  const [frequency, setFrequency] = useState<Frequency>('週次');
  const [load, setLoad] = useState<1 | 2 | 3>(2);

  const add = () => {
    if (!name.trim()) return;
    addCustomTask({
      name: name.trim(),
      category,
      frequency,
      cognitiveLoad: load,
      description: 'わが家のオリジナル家事',
      tags: ['カスタム'],
    });
    setName('');
  };

  return (
    <Screen>
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => go('home')}
          className="rounded-full border border-line bg-card px-3 py-2 text-sm"
        >
          ←
        </button>
        <h1 className="text-xl font-bold">設定</h1>
      </div>

      <section className="mb-6 rounded-2xl border border-line bg-card p-5">
        <h2 className="mb-3 text-sm font-bold">わが家のカスタム家事</h2>
        <p className="mb-4 text-xs leading-relaxed text-ink-soft">
          リストにない家事を追加できます。次の仕分けから地図に載ります。
        </p>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例: 金魚の水槽の水替え"
          maxLength={30}
          className="mb-3 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm outline-none focus:border-ink"
        />
        <div className="mb-3 grid grid-cols-3 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            aria-label="カテゴリ"
            className="rounded-xl border border-line bg-paper px-2 py-2.5 text-xs font-bold"
          >
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as Frequency)}
            aria-label="頻度"
            className="rounded-xl border border-line bg-paper px-2 py-2.5 text-xs font-bold"
          >
            {(['毎日', '週次', '月次', '不定期'] as const).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            value={load}
            onChange={(e) => setLoad(Number(e.target.value) as 1 | 2 | 3)}
            aria-label="認知負荷"
            className="rounded-xl border border-line bg-paper px-2 py-2.5 text-xs font-bold"
          >
            <option value={1}>体を動かす系</option>
            <option value={2}>段取り系</option>
            <option value={3}>気にかけ系</option>
          </select>
        </div>
        <PrimaryButton onClick={add} disabled={!name.trim()}>
          追加する
        </PrimaryButton>

        {customTasks.length > 0 && (
          <ul className="mt-4 space-y-2 border-t border-line pt-4">
            {customTasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">{t.name}</span>
                <button
                  type="button"
                  onClick={() => removeCustomTask(t.id)}
                  className="text-xs font-bold text-ink-soft"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <label className="mb-6 flex items-center justify-between rounded-2xl border border-line bg-card px-5 py-4">
        <span className="text-sm font-bold">効果音</span>
        <button
          type="button"
          role="switch"
          aria-checked={soundOn}
          onClick={() => setSoundOn(!soundOn)}
          className={`h-7 w-12 rounded-full p-1 transition ${soundOn ? 'bg-us' : 'bg-line'}`}
        >
          <span
            className={`block h-5 w-5 rounded-full bg-white transition ${soundOn ? 'translate-x-5' : ''}`}
          />
        </button>
      </label>

      <div className="mt-auto">
        <GhostButton
          onClick={() => {
            if (window.confirm('プロフィール・回答・カスタム家事をすべて消します。よろしいですか?')) {
              resetAll();
            }
          }}
          className="!text-me"
        >
          すべてのデータを消す
        </GhostButton>
        <p className="mt-3 text-center text-[10px] leading-relaxed text-ink-soft">
          データはこの端末の中にだけ保存されています。名前・連絡先などの個人情報は収集していません。
        </p>
      </div>
    </Screen>
  );
}
