'use client';

import { NewsActionsProvider } from '@/lib/NewsActionsContext';

export default function Providers({ children }: { children: React.ReactNode }) {
  return <NewsActionsProvider>{children}</NewsActionsProvider>;
}
