import createMiddleware from 'next-intl/middleware';
import { routing } from './src/shared/i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: ['/', '/(sl|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)'],
};
