'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFormContext, useWatch } from 'react-hook-form';
import { cn } from '@/shared/lib/cn';
import type { InputsFormValues } from './form-shape';

// One button drives both sides: buyAdvanced and rentAdvanced toggle together so
// the paired dropdowns in BuySide/RentSide reveal in lockstep.
export function AdvancedToggle() {
  const t = useTranslations('compare.inputs.cardAdvanced');
  const { control, setValue } = useFormContext<InputsFormValues>();
  const open = (useWatch({ control, name: 'buyAdvanced' }) as boolean | undefined) ?? false;

  return (
    <div className="flex justify-center">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setValue('buyAdvanced', next, { shouldDirty: true });
          setValue('rentAdvanced', next, { shouldDirty: true });
        }}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
      >
        {open ? t('hide') : t('show')}
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
    </div>
  );
}
