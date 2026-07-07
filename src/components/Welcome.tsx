import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { PrimaryButton, Screen } from './ui';

const SLIDES = [
  {
    emoji: '🗺️',
    title: 'うちの家事、\n地図にしてみよう',
    body: '「名もなき家事」までぜんぶ載せた、ふたりの家事の地図をつくるアプリです。',
  },
  {
    emoji: '👆',
    title: 'スワイプで\n仕分けるだけ',
    body: 'ひとり15分。ふたりの答えを突き合わせると、見えていなかった家事が浮かび上がります。',
  },
  {
    emoji: '💡',
    title: '「へえ、\nそうだったんだ」',
    body: '結果は、ふたりの発見として届きます。まずは家のことをすこしだけ教えてください。',
  },
];

export function Welcome() {
  const go = useAppStore((s) => s.go);
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  return (
    <Screen className="justify-between">
      <div className="flex flex-1 flex-col items-center justify-center text-center" key={i}>
        <div className="anim-pop-in text-7xl">{slide.emoji}</div>
        <h1 className="anim-rise-1 mt-8 whitespace-pre-line text-3xl font-bold leading-snug">
          {slide.title}
        </h1>
        <p className="anim-rise-2 mt-5 max-w-xs text-sm leading-relaxed text-ink-soft">
          {slide.body}
        </p>
      </div>
      <div className="mt-6">
        <div className="mb-5 flex justify-center gap-2">
          {SLIDES.map((_, d) => (
            <span
              key={d}
              className={`h-2 rounded-full transition-all ${d === i ? 'w-6 bg-ink' : 'w-2 bg-line'}`}
            />
          ))}
        </div>
        <PrimaryButton onClick={() => (last ? go('profile') : setI(i + 1))}>
          {last ? '家のことを教える' : 'つぎへ'}
        </PrimaryButton>
      </div>
    </Screen>
  );
}
