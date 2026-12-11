import React from 'react';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useRouter } from '@/state/RouterContext';

export function NotFoundPage() {
  const { navigate } = useRouter();
  return (
    <div className="py-10">
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title="Page not found"
        description="That link doesn’t match a page in Gradi. Head back to Home to see your subjects and grades."
        actionLabel="Go to Home"
        onAction={() => navigate('#/dashboard')}
      />
    </div>
  );
}
