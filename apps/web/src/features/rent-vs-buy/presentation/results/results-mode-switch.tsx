'use client';

import { useTranslations } from 'next-intl';
import { Receipt, TrendingUp } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { ResultsFrame } from './results-frame';

interface ResultsModeSwitchProps {
  value: ResultsFrame;
  onChange: (frame: ResultsFrame) => void;
}

const ORDER: ResultsFrame[] = ['costs', 'wealth'];

export function ResultsModeSwitch({ value, onChange }: ResultsModeSwitchProps) {
  const t = useTranslations('compare.results.mode');

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const i = ORDER.indexOf(value);
    onChange(ORDER[(i + (e.key === 'ArrowRight' ? 1 : ORDER.length - 1)) % ORDER.length]!);
  };

  return (
    <div
      role="tablist"
      aria-label={t('label')}
      onKeyDown={onKeyDown}
      className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-card"
    >
      <Segment
        frame="costs"
        active={value === 'costs'}
        onSelect={onChange}
        icon={<Receipt className="h-[18px] w-[18px]" />}
        label={t('costs')}
        hint={t('costsHint')}
      />
      <Segment
        frame="wealth"
        active={value === 'wealth'}
        onSelect={onChange}
        icon={<TrendingUp className="h-[18px] w-[18px]" />}
        label={t('wealth')}
        hint={t('wealthHint')}
      />
    </div>
  );
}

function Segment({
  frame,
  active,
  onSelect,
  icon,
  label,
  hint,
}: {
  frame: ResultsFrame;
  active: boolean;
  onSelect: (f: ResultsFrame) => void;
  icon: React.ReactNode;
  label: string;
  hint: string;
}) {
  const wealth = frame === 'wealth';
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      onClick={() => onSelect(frame)}
      className={cn(
        'flex items-center justify-center gap-2.5 rounded-lg px-3 py-3 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !active && 'text-muted-foreground hover:text-foreground',
        active && !wealth && 'bg-muted text-foreground shadow-elevated',
        active && wealth && 'bg-wealth-surface text-[#065F46] shadow-elevated',
      )}
    >
      {icon}
      <span className="flex flex-col items-start leading-tight">
        <span>{label}</span>
        <span
          className={cn(
            'text-[11px] font-medium',
            active && wealth ? 'text-wealth' : 'text-muted-foreground',
          )}
        >
          {hint}
        </span>
      </span>
    </button>
  );
}
