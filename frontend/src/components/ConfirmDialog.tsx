import * as Dialog from '@radix-ui/react-dialog';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchImpact, type ImpactKind } from '../api/hooks';
import type { ContactImpact, DealImpact, OrganizationImpact } from '../api/types';
import { contactMessage, dealMessage, organizationMessage } from '../lib/deleteMessages';

export type DeleteKind = ImpactKind | 'activities';

const NOUN: Record<DeleteKind, string> = {
  organizations: 'organization',
  contacts: 'contact',
  deals: 'deal',
  activities: 'activity',
};

/**
 * Asks before every delete (R4.1). Loads the delete-impact counts first, so the
 * message says exactly what will happen to linked records.
 */
export default function ConfirmDialog({
  kind,
  id,
  name,
  onConfirm,
  onClose,
}: {
  kind: DeleteKind;
  id: number;
  name: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const impact = useQuery({
    queryKey: ['delete-impact', kind, id],
    queryFn: () => fetchImpact(kind as ImpactKind, id),
    enabled: kind !== 'activities',
    staleTime: 0,
    gcTime: 0,
  });

  let message: string | null = null;
  if (kind === 'activities') message = `Delete this activity, "${name}"? This can't be undone.`;
  else if (impact.data) {
    if (kind === 'organizations') message = organizationMessage(impact.data as OrganizationImpact);
    if (kind === 'contacts') message = contactMessage(impact.data as ContactImpact);
    if (kind === 'deals') message = dealMessage(impact.data as DealImpact);
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The delete didn't work. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay dialog-overlay" />
        <Dialog.Content className="dialog" role="alertdialog">
          <Dialog.Title asChild>
            <h2>Delete {NOUN[kind]}</h2>
          </Dialog.Title>
          <Dialog.Description asChild>
            <p>
              {message ??
                (impact.isError
                  ? 'Could not check what this would affect. Close and try again.'
                  : 'Checking linked records…')}
            </p>
          </Dialog.Description>
          {error && (
            <div className="form-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}
          <div className="form-actions">
            <Dialog.Close className="btn">Cancel</Dialog.Close>
            <button type="button" className="btn danger" disabled={!message || busy} onClick={confirm}>
              Delete {NOUN[kind]}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
