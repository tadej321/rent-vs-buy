import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;
  const resolvedLocale =
    locale && (routing.locales as readonly string[]).includes(locale)
      ? (locale as (typeof routing.locales)[number])
      : routing.defaultLocale;

  return {
    locale: resolvedLocale,
    messages: (await import(`../../../messages/${resolvedLocale}.json`)).default,
  };
});
