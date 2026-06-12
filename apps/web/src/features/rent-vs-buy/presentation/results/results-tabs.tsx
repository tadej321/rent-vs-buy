'use client';

import { useTranslations } from 'next-intl';
import type { ExtendedComparisonResult } from '@/features/rent-vs-buy/application/run-comparison';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ExpensesChart } from './expenses-chart';
import { YearlyBreakdownTable } from './yearly-breakdown-table';

interface ResultsTabsProps {
  result: ExtendedComparisonResult;
}

export function ResultsTabs({ result }: ResultsTabsProps) {
  const t = useTranslations('compare.results.tabs');
  return (
    <Tabs defaultValue="expenses" className="w-full">
      <TabsList>
        <TabsTrigger value="expenses">{t('expenses')}</TabsTrigger>
        <TabsTrigger value="yearly">{t('yearly')}</TabsTrigger>
      </TabsList>
      <TabsContent value="expenses">
        <ExpensesChart result={result} />
      </TabsContent>
      <TabsContent value="yearly">
        <YearlyBreakdownTable result={result} />
      </TabsContent>
    </Tabs>
  );
}
