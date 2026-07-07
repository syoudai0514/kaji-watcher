import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { HouseholdProfile } from '../types';
import { PrimaryButton, Screen } from './ui';

type ChildBand = HouseholdProfile['childBands'][number];

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2.5 text-sm font-bold transition active:scale-95 ${
        active ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink-soft'
      }`}
    >
      {label}
    </button>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="anim-rise mb-7">
      <p className="mb-3 text-sm font-bold">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function ProfileSetup() {
  const completeProfile = useAppStore((s) => s.completeProfile);
  const [childBands, setChildBands] = useState<ChildBand[]>([]);
  const [housing, setHousing] = useState<HouseholdProfile['housing'] | null>(null);
  const [hasCar, setHasCar] = useState<boolean | null>(null);
  const [hasGardenOrPlants, setHasGardenOrPlants] = useState<boolean | null>(null);
  const [hasPet, setHasPet] = useState<boolean | null>(null);

  const toggleBand = (b: ChildBand) =>
    setChildBands((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));

  const ready = housing !== null && hasCar !== null && hasGardenOrPlants !== null && hasPet !== null;

  const submit = () => {
    if (!ready) return;
    completeProfile({
      childBands,
      housing: housing!,
      hasCar: hasCar!,
      hasGardenOrPlants: hasGardenOrPlants!,
      hasPet: hasPet!,
    });
  };

  return (
    <Screen>
      <h1 className="mb-1 text-2xl font-bold">家のことを教えてください</h1>
      <p className="mb-8 text-xs leading-relaxed text-ink-soft">
        おふたりに関係のある家事だけを地図に載せるために使います。名前などの個人情報は聞きません。
      </p>

      <Question title="お子さんは?(あてはまるもの全部)">
        <ToggleChip label="0〜2歳" active={childBands.includes('baby')} onClick={() => toggleBand('baby')} />
        <ToggleChip label="3〜6歳" active={childBands.includes('preschooler')} onClick={() => toggleBand('preschooler')} />
        <ToggleChip label="小学生以上" active={childBands.includes('schoolKid')} onClick={() => toggleBand('schoolKid')} />
      </Question>

      <Question title="住まいは?">
        <ToggleChip label="マンション・アパート" active={housing === 'apartment'} onClick={() => setHousing('apartment')} />
        <ToggleChip label="戸建て" active={housing === 'house'} onClick={() => setHousing('house')} />
      </Question>

      <Question title="車は?">
        <ToggleChip label="ある" active={hasCar === true} onClick={() => setHasCar(true)} />
        <ToggleChip label="ない" active={hasCar === false} onClick={() => setHasCar(false)} />
      </Question>

      <Question title="庭・ベランダの植物は?">
        <ToggleChip label="ある" active={hasGardenOrPlants === true} onClick={() => setHasGardenOrPlants(true)} />
        <ToggleChip label="ない" active={hasGardenOrPlants === false} onClick={() => setHasGardenOrPlants(false)} />
      </Question>

      <Question title="ペットは?">
        <ToggleChip label="いる" active={hasPet === true} onClick={() => setHasPet(true)} />
        <ToggleChip label="いない" active={hasPet === false} onClick={() => setHasPet(false)} />
      </Question>

      <div className="mt-auto pt-4">
        <PrimaryButton onClick={submit} disabled={!ready}>
          地図の下書きをつくる
        </PrimaryButton>
      </div>
    </Screen>
  );
}
