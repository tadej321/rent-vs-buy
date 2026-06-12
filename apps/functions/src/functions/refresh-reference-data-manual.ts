import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';
import { refreshReferenceData } from '../lib/application/refresh-reference-data';

// Manual companion to refreshReferenceDataMonthly — invoke this when you need
// to re-run the ingestion without waiting for the monthly cron (data fix,
// debugging, after editing an adapter). The trigger uses the same orchestrator
// so behaviour stays in lockstep with the scheduled run.
//
// Authentication: `invoker: 'private'` means the function rejects anonymous
// HTTP calls — only authenticated GCP identities with `roles/run.invoker` on
// this Cloud Run service can hit it. To call it from a developer machine:
//
//   gcloud functions call refreshReferenceDataManual --region=<region>
//
// or `curl` with an identity token:
//
//   curl -H "Authorization: bearer $(gcloud auth print-identity-token)" \
//        https://<region>-<project>.cloudfunctions.net/refreshReferenceDataManual
//
// Method: POST only. Other methods get 405 — the endpoint mutates Firestore
// and should not be reachable via accidental GETs.
export const refreshReferenceDataManual = onRequest(
  {
    timeoutSeconds: 540,
    memory: '512MiB',
    invoker: 'private',
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).set('Allow', 'POST').send({ error: 'method_not_allowed' });
      return;
    }

    logger.info('refreshReferenceDataManual: starting manual refresh');
    try {
      await refreshReferenceData();
      logger.info('refreshReferenceDataManual: completed');
      res.status(200).send({ status: 'ok' });
    } catch (err) {
      // refreshReferenceData() catches per-source failures internally; an
      // exception here means the orchestrator itself broke.
      logger.error('refreshReferenceDataManual: orchestrator failed', err);
      res.status(500).send({ error: 'orchestrator_failed' });
    }
  },
);
