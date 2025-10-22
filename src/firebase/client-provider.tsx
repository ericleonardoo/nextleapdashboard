'use client';
import { initializeFirebase } from './index';
import { FirebaseProvider } from './provider';

// Re-export everything from this file that is available in `index.ts`
export * from '.';

type Props = {
  children?: React.ReactNode;
};

// It's quite common to want to use the Firebase SDK on the client.
// This Provider is a convenient way to do that. It will initialize
// the Firebase app and make it available to all of its children.
//
// To use it, wrap your layout with it:
//
// export default function RootLayout({ children }: { children: React.ReactNode }) {
//   return (
//     <html lang="en">
//       <body>
//         <FirebaseClientProvider>{children}</FirebaseClientProvider>
//       </body>
//     </html>
//   );
// }
//
// Then in your components, you can use the `useFirebase` hook to
// get the Firebase app instance:
//
// const { auth, firestore } = useFirebase();
//
// This is a client-only provider.

let app: any;

export const FirebaseClientProvider = ({ children }: Props) => {
  if (!app) {
    app = initializeFirebase();
  }

  return <FirebaseProvider {...app}>{children}</FirebaseProvider>;
};
