import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { PartnerId } from '../types';
import { PrimaryButton, Screen } from './ui';

const DIRECTIONS = [
  { arrow: '→', label: 'わたしがやっている', color: 'text-me' },
  { arrow: '←', label: 'パートナーがやっている', color: 'text-partner' },
  { arrow: '↑', label: 'ふたりでやっている', color: 'text-us' },
  { arrow: '↓', label: 'だれもやっていない', color: 'text-nobody' },
];

export function SessionIntro() {
  const session = useAppStore((s) => s.session);
  const deckIds = useAppStore((s) => s.deckIds);
  const nicknames = useAppStore((s) => s.nicknames);
  const setNickname = useAppStore((s) => s.setNickname);
  const soundOn = useAppStore((s) => s.soundOn);
  const setSoundOn = useAppStore((s) => s.setSoundOn);
  const startSession = useAppStore((s) => s.startSession);

  const partner: PartnerId = session.completed.A ? 'B' : 'A';
  const [name, setName] = useState('');

  const start = () => {
    if (name.trim()) setNickname(partner, name.trim());
    startSession(partner);
  };

  return (
    <Screen>
      <h1 className="mb-2 text-2xl font-bold">
        {partner === 'A' ? 'さきに仕分けする人の番です' : 'こうたい。あなたの番です'}
      </h1>
      <p className="mb-6 text-xs leading-relaxed text-ink-soft">
        {deckIds.length}枚の家事カードをスワイプで仕分けます。目安は15分。
        直感でどんどん進めてください。
        {partner === 'B' && ' さきの人の回答は、ふたりとも終わるまで見られません。'}
      </p>

      <div className="mb-6 rounded-2xl border border-line bg-card p-5">
        <p className="mb-3 text-sm font-bold">スワイプの方向</p>
        <div className="grid grid-cols-2 gap-3">
          {DIRECTIONS.map((d) => (
            <div key={d.arrow} className="flex items-center gap-2">
              <span className={`text-2xl font-bold ${d.color}`}>{d.arrow}</span>
              <span className="text-xs font-bold text-ink-soft">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-soft">
          存在を知らなかった家事は「💡この家事、初耳」を。正直に押すほど、あとの発見がおもしろくなります。
        </p>
      </div>

      <label className="mb-4 block">
        <span className="mb-2 block text-sm font-bold">よび名(任意)</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`例: ${partner === 'A' ? 'あき' : 'はる'}(未入力なら「${nicknames[partner]}」)`}
          maxLength={8}
          className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm outline-none focus:border-ink"
        />
      </label>

      <label className="mb-8 flex items-center justify-between rounded-xl border border-line bg-card px-4 py-3">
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
        <PrimaryButton onClick={start}>仕分けをはじめる</PrimaryButton>
      </div>
    </Screen>
  );
}
