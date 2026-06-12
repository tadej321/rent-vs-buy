'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { cn } from '@/shared/lib/cn';

const LOCALES = ['sl', 'en'] as const;

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  function switchTo(target: string) {
    if (target === locale) return;
    // Pathname includes the leading locale segment — swap it.
    const next = pathname.replace(/^\/(sl|en)(?=\/|$)/, `/${target}`);
    router.replace(next);
  }

  return (
    <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5 text-xs">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => switchTo(l)}
          className={cn(
            'rounded px-2 py-1 font-medium uppercase tracking-wider transition-colors',
            l === locale ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
