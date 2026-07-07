import type { ReactNode } from 'react';
import type { Category } from '../types';

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-2xl bg-ink py-4 text-base font-bold text-paper transition active:scale-[0.98] disabled:opacity-30 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border border-line bg-card py-3.5 text-sm font-bold text-ink transition active:scale-[0.98] ${className}`}
    >
      {children}
    </button>
  );
}

export const CATEGORY_EMOJI: Record<Category, string> = {
  炊事: '🍳',
  洗濯: '🧺',
  掃除: '🧹',
  育児: '🧸',
  管理: '📋',
  社会: '🎁',
};

export function CategoryChip({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-nobody-soft px-2.5 py-1 text-xs font-bold text-ink-soft">
      {CATEGORY_EMOJI[category]} {category}
    </span>
  );
}

export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-6 ${className}`}>
      {children}
    </div>
  );
}

/** 紙吹雪(章の踏破・結果リビール用) */
export function Confetti({ count = 24 }: { count?: number }) {
  const colors = ['#e05e41', '#3b82c4', '#3f9b63', '#d9832b', '#8a76c9'];
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${(i * 41) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 8) * 0.09}s`,
            animationDuration: `${1.3 + ((i * 7) % 10) / 12}s`,
          }}
        />
      ))}
    </>
  );
}
