import React from 'react';
import { Sparkles } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useRouter } from '@/state/RouterContext';

export function DemoPage() {
  const { navigate } = useRouter();

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="gradi-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#5CD8B4]">
          <Sparkles className="h-5 w-5" />
          <h2 className="text-lg font-semibold text-white">
            Gradi Status & Visual Reference
          </h2>
        </div>
        <p className="text-sm text-[#A1A1AA] leading-relaxed">
          Static preview of Gradi’s status badges and card styling. No account
          data is read or modified on this page.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge variant="emerald" icon="check" label="Passing / Active" />
          <StatusBadge variant="amber" icon="clock" label="Pending / Warning" />
          <StatusBadge variant="red" icon="alert" label="Overdue / Error" />
          <StatusBadge variant="blue" icon="info" label="Info" />
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('#/dashboard')}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-sm font-medium text-white"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
