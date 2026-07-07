import { useAppStore } from '../store/useAppStore';
import { PrimaryButton, Screen } from './ui';

export function Handoff() {
  const go = useAppStore((s) => s.go);
  const nicknames = useAppStore((s) => s.nicknames);

  return (
    <Screen className="items-center justify-center text-center">
      <div className="anim-pop-in text-7xl">✉️</div>
      <h1 className="anim-rise-1 mt-8 text-2xl font-bold">
        {nicknames.A}の回答を
        <br />
        封筒にしまいました
      </h1>
      <p className="anim-rise-2 mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">
        ふたりとも仕分けが終わるまで、中身はだれにも見えません。
        スマホをパートナーに渡してください。
      </p>
      <div className="anim-rise-3 mt-12 w-full">
        <PrimaryButton onClick={() => go('sessionIntro')}>交代して仕分けをはじめる</PrimaryButton>
      </div>
    </Screen>
  );
}
