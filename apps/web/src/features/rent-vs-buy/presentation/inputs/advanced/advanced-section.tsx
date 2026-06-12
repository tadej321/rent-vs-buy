'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/collapsible';
import { cn } from '@/shared/lib/cn';

type Tone = 'neutral' | 'buy' | 'rent';

interface AdvancedSectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  tone?: Tone;
}

const WRAPPER_BY_TONE: Record<Tone, string> = {
  neutral: 'border-border bg-secondary/30',
  buy: 'border-buy/20',
  rent: 'border-rent/20',
};

const TRIGGER_BY_TONE: Record<Tone, string> = {
  neutral: 'hover:bg-secondary/60',
  buy: 'bg-buy/[0.08] hover:bg-buy/[0.14]',
  rent: 'bg-rent/[0.08] hover:bg-rent/[0.14]',
};

export function AdvancedSection({ title, subtitle, children, defaultOpen = false, tone = 'neutral' }: AdvancedSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className={cn('rounded-md border', WRAPPER_BY_TONE[tone])}>
      <CollapsibleTrigger
        className={cn(
          'flex w-full items-center justify-between gap-3 rounded-md px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
          TRIGGER_BY_TONE[tone],
        )}
      >
        <div className="min-w-0">
          <p className="text-sm font-medium">{title}</p>
          {subtitle ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border bg-card px-4 py-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
