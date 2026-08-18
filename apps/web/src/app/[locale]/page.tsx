import { setRequestLocale } from 'next-intl/server';
import { getReferenceData } from '@/server/reference-data';
import { computeRegionalOutlook } from '@/features/rent-vs-buy/application/compute-regional-outlook';
import { MUNICIPALITIES, REGIONS } from '@/features/rent-vs-buy/presentation/scenario-form/municipalities';
import { HomePageFrame } from '@/features/rent-vs-buy/presentation/layout/home-page-frame';
import { RegionalOutlookMap } from '@/features/rent-vs-buy/presentation/explore/regional-outlook-map';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const referenceData = await getReferenceData();
  const outlook = computeRegionalOutlook({
    referenceData,
    municipalities: MUNICIPALITIES,
    regions: REGIONS,
  });

  return (
    <HomePageFrame>
      <RegionalOutlookMap outlook={outlook} regions={REGIONS} />
    </HomePageFrame>
  );
}
