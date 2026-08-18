import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { LocaleSwitcher } from './locale-switcher';

interface HomePageFrameProps {
  children: ReactNode;
}

export async function HomePageFrame({ children }: HomePageFrameProps) {
  const t = await getTranslations('home.frame');
  const locale = await getLocale();
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <div>
            <h1 className="text-base font-semibold tracking-tight">{t('title')}</h1>
            <p className="hidden text-xs text-muted-foreground sm:block">{t('subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/${locale}/compare`}
              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-card px-3 text-sm font-medium transition-colors hover:bg-secondary"
            >
              {t('openCalculator')}
            </a>
            <LocaleSwitcher />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
