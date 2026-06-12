'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/collapsible';
import { cn } from '@/shared/lib/cn';

type Tone = 'neutral' | 'buy' | 'rent';

interface BreakdownSectionProps {
  title: string;
  summaryValue: number;
  formatValue: (v: number) => string;
  children: ReactNode;
  tone?: Tone;
}

const WRAPPER_BY_TONE: Record<Tone, string> = {
  neutral: 'border-border bg-card',
  buy: 'border-buy/30 bg-buy/[0.04]',
  rent: 'border-rent/30 bg-rent/[0.04]',
};

const RAIL_BY_TONE: Record<Tone, string> = {
  neutral: '',
  buy: 'before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l-lg before:bg-buy',
  rent: 'before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l-lg before:bg-rent',
};

export function BreakdownSection({ title, summaryValue, formatValue, children, tone = 'neutral' }: BreakdownSectionProps) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn('relative rounded-lg border shadow-card', WRAPPER_BY_TONE[tone], RAIL_BY_TONE[tone])}
    >
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 rounded-lg px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1">
        <div className="flex items-baseline gap-3">
          <p className="text-base font-semibold text-foreground">{title}</p>
          <span className="font-mono text-sm tabular-nums text-muted-foreground">{formatValue(summaryValue)}</span>
        </div>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border bg-card px-5 py-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

interface LineProps {
  label: string;
  value: number;
  emphasis?: boolean;
  formatter?: (v: number) => string;
}

const defaultFmt = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function BreakdownLine({ label, value, emphasis, formatter }: LineProps) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3 py-1.5 text-sm', emphasis && 'border-t border-border pt-3 font-semibold')}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums text-foreground">
        {(formatter ?? ((v: number) => defaultFmt.format(Math.round(v))))(value)}
      </span>
    </div>
  );
}
