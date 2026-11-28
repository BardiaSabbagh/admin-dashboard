import { Suspense, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers';
import { createAppRouter } from './router';
import { Spinner } from '@/components/feedback/States';

export default function App() {
  const [router] = useState(createAppRouter);
  return (
    <AppProviders>
      <Suspense fallback={<Spinner label="Loading" className="min-h-screen" />}>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </Suspense>
    </AppProviders>
  );
}
