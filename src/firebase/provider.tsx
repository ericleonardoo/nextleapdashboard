// This is the top-level provider for the Firebase SDK.
// It is recommended to wrap your entire app with this provider.
//
// You can use this provider to share the Firebase app instance
// across your app.
//
// To use it, wrap your app with it:
//
// <FirebaseProvider>
//  <YourApp />
// </FirebaseProvider>
//
// Then in your components, you can use the `useFirebase` hook to
// get the Firebase app instance:
//
// const { auth, firestore } = useFirebase();
'use client';
import { createContext, useContext } from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

// The context that will be shared with the rest of the app.
// It's pre-typed so that we can use it in a type-safe way.
const FirebaseContext = createContext<{
  firebaseApp: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
}>({
  firebaseApp: null,
  auth: null,
  firestore: null,
});

// The hook that will be used to access the context.
// It's pre-typed so that we can use it in a type-safe way.
export const useFirebase = () => {
  const context = useContext(FirebaseContext);

  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }

  return context;
};

// The hook that will be used to access the Firebase app instance.
export const useFirebaseApp = () => {
  const { firebaseApp } = useFirebase();
  return firebaseApp;
};

// The hook that will be used to access the Firebase Auth instance.
export const useAuth = () => {
  const { auth } = useFirebase();
  return auth;
};

// The hook that will be used to access the Firebase Firestore instance.
export const useFirestore = () => {
  const { firestore } = useFirebase();
  return firestore;
};

type Props = {
  children?: React.ReactNode;
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
};

// The provider that will be used to share the Firebase app instance.
export const FirebaseProvider = ({
  children,
  firebaseApp,
  auth,
  firestore,
}: Props) => {
  return (
    <FirebaseContext.Provider value={{ firebaseApp, auth, firestore }}>
      {children}
    </FirebaseContext.Provider>
  );
};
