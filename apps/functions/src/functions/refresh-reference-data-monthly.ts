import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { refreshReferenceData } from '../lib/application/refresh-reference-data';

// Cloud Scheduler runs this on the 1st of each month at 03:00 Europe/Ljubljana.
// Cron: minute hour day-of-month month day-of-week.
export const refreshReferenceDataMonthly = onSchedule(
  {
    schedule: '0 3 1 * *',
    timeZone: 'Europe/Ljubljana',
    timeoutSeconds: 540,
    memory: '512MiB',
    retryCount: 1,
  },
  async () => {
    logger.info('refreshReferenceDataMonthly: starting monthly refresh');
    await refreshReferenceData();
    logger.info('refreshReferenceDataMonthly: completed');
  },
);
