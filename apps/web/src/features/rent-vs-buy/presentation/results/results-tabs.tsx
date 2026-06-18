'use client';

import { useTranslations } from 'next-intl';
import type { ExtendedComparisonResult } from '@/features/rent-vs-buy/application/run-comparison';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ExpensesChart } from './expenses-chart';
import { WealthChart } from './wealth-chart';
import { YearlyBreakdownTable } from './yearly-breakdown-table';
import type { ResultsFrame } from './results-frame';

interface ResultsTabsProps {
  result: ExtendedComparisonResult;
  frame: ResultsFrame;
}

export function ResultsTabs({ result, frame }: ResultsTabsProps) {
  const t = useTranslations('compare.results.tabs');
  return (
    <Tabs defaultValue="expenses" className="w-full">
      <TabsList>
        <TabsTrigger value="expenses">
          {frame === 'wealth' ? t('wealth') : t('expenses')}
        </TabsTrigger>
        <TabsTrigger value="yearly">{t('yearly')}</TabsTrigger>
      </TabsList>
      <TabsContent value="expenses">
        {frame === 'wealth' ? <WealthChart result={result} /> : <ExpensesChart result={result} />}
      </TabsContent>
      <TabsContent value="yearly">
        <YearlyBreakdownTable result={result} frame={frame} />
      </TabsContent>
    </Tabs>
  );
}
