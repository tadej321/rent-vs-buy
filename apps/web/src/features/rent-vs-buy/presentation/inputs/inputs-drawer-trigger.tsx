'use client';

import { useTranslations } from 'next-intl';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/shared/ui/button';

// Mobile-only anchor that scrolls the user down to the inputs section.
// (The inputs always live in DOM under #inputs, stacked below results on
// mobile and side-by-side on desktop.)
export function InputsDrawerTrigger() {
  const t = useTranslations('compare.inputs');
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="lg:hidden inline-flex items-center gap-2"
    >
      <a href="#inputs">
        <SlidersHorizontal className="h-4 w-4" />
        {t('editInputs')}
      </a>
    </Button>
  );
}
