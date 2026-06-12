import { setRequestLocale } from 'next-intl/server';
import { getReferenceData } from '@/server/reference-data';
import { ComparisonShell } from '@/features/rent-vs-buy/presentation/comparison/comparison-shell';
import { ComparePageFrame } from '@/features/rent-vs-buy/presentation/layout/compare-page-frame';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ComparePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const referenceData = await getReferenceData();

  return (
    <ComparePageFrame>
      <ComparisonShell initialReferenceData={referenceData} />
    </ComparePageFrame>
  );
}
