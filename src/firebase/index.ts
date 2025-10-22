import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

import { FirebaseProvider, useFirebase, useFirebaseApp, useFirestore, useAuth } from './provider';
import { FirebaseClientProvider } from './client-provider';
import { useCollection } from './firestore/use-collection';
import { useDoc } from './firestore/use-doc';
import { useUser } from './auth/use-user';


// Initializes and returns a Firebase app instance.
//
// This is a public-facing function that you can use to initialize
// the Firebase app. It's safe to call this multiple times. If the
// app has already been initialized, it will return the existing
// app instance.
//
// This is not a React hook. You can use it in any context.
//
// To get the app instance, you can do this:
//
// const { app } = initializeFirebase();
//
// To get the Auth and Firestore instances, you can do this:
//
// const { auth, firestore } = initializeFirebase();
//
// See the documentation for more details:
// https://firebase.google.com/docs/web/setup
export const initializeFirebase = (): {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
} => {
  if (getApps().length) {
    const firebaseApp = getApp();
    const auth = getAuth(firebaseApp);
    const firestore = getFirestore(firebaseApp);
    return { firebaseApp, auth, firestore };
  }

  const firebaseApp = initializeApp(firebaseConfig);
  const auth = getAuth(firebaseApp);
  const firestore = getFirestore(firebaseApp);

  return { firebaseApp, auth, firestore };
};


export {
  FirebaseProvider,
  FirebaseClientProvider,
  useCollection,
  useDoc,
  useUser,
  useFirebase,
  useFirebaseApp,
  useFirestore,
  useAuth,
};
