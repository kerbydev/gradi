import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  requirePhrase?: string;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  requirePhrase,
}: ConfirmDialogProps) {
  const [phrase, setPhrase] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setPhrase('');
      setSubmitting(false);
    }
  }, [open]);

  const canConfirm =
    !requirePhrase || phrase.trim() === requirePhrase.trim();

  const handleConfirm = async () => {
    if (!canConfirm || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl bg-[#1E1E24] border border-[#26262C] p-3.5">
          <AlertTriangle
            className={`h-5 w-5 shrink-0 mt-0.5 ${
              danger ? 'text-[#F87171]' : 'text-[#FBBF24]'
            }`}
          />
          <p className="text-sm text-[#A1A1AA] leading-relaxed">{description}</p>
        </div>

        {requirePhrase && (
          <div>
            <label className="block text-sm font-medium text-[#A1A1AA] mb-1.5">
              Type{' '}
              <span className="font-semibold text-white">{requirePhrase}</span>{' '}
              to confirm
            </label>
            <input
              type="text"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              placeholder={requirePhrase}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#F87171] focus:ring-1 focus:ring-[#F87171]"
            />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] text-sm font-medium text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm || submitting}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 ${
              danger
                ? 'bg-[#F87171] hover:bg-[#FCA5A5] text-[#07080A] focus-visible:ring-[#F87171]'
                : 'bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] focus-visible:ring-[#5CD8B4]'
            }`}
          >
            {submitting ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
