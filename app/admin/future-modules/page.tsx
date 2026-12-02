import { notFound } from 'next/navigation';
import { env } from '@/src/lib/env';
import { FutureModulesPage } from '@/src/views/future/FutureModulesPage';

export default function Page() {
  if (!env.NEXT_PUBLIC_ENABLE_FUTURE_MODULES) {
    notFound();
  }
  return <FutureModulesPage />;
}
