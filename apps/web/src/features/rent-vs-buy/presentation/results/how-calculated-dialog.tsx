'use client';

import { useTranslations } from 'next-intl';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog';

export function HowCalculatedDialog() {
  const t = useTranslations('compare.results.howCalculated');
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
          <HelpCircle className="h-4 w-4" />
          {t('trigger')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('subtitle')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm leading-relaxed">
          <Section heading={t('sections.taxes.heading')}>
            <Citation source="ZDPN-2 (FURS)">{t('sections.taxes.transferTax')}</Citation>
            <Citation source="ZDDV-1 (FURS)">{t('sections.taxes.vat')}</Citation>
            <Citation source="ZDoh-2 (FURS)">{t('sections.taxes.cgt')}</Citation>
          </Section>
          <Section heading={t('sections.fees.heading')}>
            <Citation source={t('sections.fees.nuszSource')}>{t('sections.fees.nusz')}</Citation>
            <Citation source={t('sections.fees.notarySource')}>{t('sections.fees.notary')}</Citation>
            <Citation source={t('sections.fees.rezervniSource')}>{t('sections.fees.rezervni')}</Citation>
          </Section>
          <Section heading={t('sections.data.heading')}>
            <Citation source="Banka Slovenije (BSI)">{t('sections.data.mortgageRates')}</Citation>
            <Citation source="SURS HPI">{t('sections.data.appreciation')}</Citation>
            <Citation source="GURS ETN">{t('sections.data.rents')}</Citation>
            <Citation source="SURS CPI">{t('sections.data.cpi')}</Citation>
          </Section>
          <Section heading={t('sections.method.heading')}>
            <p className="text-muted-foreground">{t('sections.method.body')}</p>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{heading}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Citation({ source, children }: { source: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-secondary/40 p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{source}</p>
      <p className="mt-1 text-foreground">{children}</p>
    </div>
  );
}
