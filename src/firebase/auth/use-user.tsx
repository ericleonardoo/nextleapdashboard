// A simple hook to get the current user's auth state.
//
// This hook is a wrapper around the `onAuthStateChanged` method
// from the Firebase Auth SDK. It will return the current user
// object, or null if the user is not logged in.
//
// It also returns a `loading` boolean that will be true while
// the user's auth state is being determined.
//
// You can use it like this:
//
// const { user, loading } = useUser();
'use client';
import { useEffect, useState } from 'react';
import { type User, onAuthStateChanged } from 'firebase/auth';

import { useAuth } from '../provider';

export const useUser = () => {
  const auth = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  return { user, loading };
};
