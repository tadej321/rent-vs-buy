import * as admin from 'firebase-admin';

// Sole entry point for the Firebase Admin SDK across the workspace.
//
// `getFirestore()` / `getStorage()` lazily call `admin.initializeApp()` on
// first use and memoise the underlying handles. Tests inject fakes through
// service constructors and so never trigger initialisation.

let firestoreInstance: admin.firestore.Firestore | undefined;
let storageInstance: admin.storage.Storage | undefined;

function ensureInitialized(): void {
  if (admin.apps.length > 0) return;
  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.FIREBASE_PROJECT_ID;
  admin.initializeApp(projectId ? { projectId } : undefined);
}

export function getFirestore(): admin.firestore.Firestore {
  if (!firestoreInstance) {
    ensureInitialized();
    firestoreInstance = admin.firestore();
  }
  return firestoreInstance;
}

export function getStorage(): admin.storage.Storage {
  if (!storageInstance) {
    ensureInitialized();
    storageInstance = admin.storage();
  }
  return storageInstance;
}

export type Firestore = admin.firestore.Firestore;
export type DocumentData = admin.firestore.DocumentData;
export type Storage = admin.storage.Storage;
