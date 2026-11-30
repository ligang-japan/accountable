import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useDelete } from '../api/hooks';
import type { Activity, Contact, Deal, Organization } from '../api/types';
import ConfirmDialog, { type DeleteKind } from './ConfirmDialog';
import ActivityForm, { type ActivityLink } from './forms/ActivityForm';
import ContactForm from './forms/ContactForm';
import DealForm, { type DealDefaults } from './forms/DealForm';
import OrganizationForm from './forms/OrganizationForm';
import SidePanel from './SidePanel';
import { useToast } from './Toast';

export type FormRequest =
  | { kind: 'organization'; record?: Organization }
  | { kind: 'contact'; record?: Contact; defaults?: { organization_id?: number | null } }
  | { kind: 'deal'; record?: Deal; defaults?: DealDefaults }
  | { kind: 'activity'; record?: Activity; link?: ActivityLink };

export interface DeleteRequest {
  kind: DeleteKind;
  id: number;
  name: string;
  /** Called after the delete, e.g. to leave the deleted record's page. */
  onDeleted?: () => void;
}

interface Ui {
  openForm: (request: FormRequest) => void;
  confirmDelete: (request: DeleteRequest) => void;
}

const UiContext = createContext<Ui>({ openForm: () => {}, confirmDelete: () => {} });

const TITLES = { organization: 'organization', contact: 'contact', deal: 'deal', activity: 'activity' } as const;
const DONE: Record<DeleteKind, string> = {
  organizations: 'Organization deleted.',
  contacts: 'Contact deleted.',
  deals: 'Deal deleted.',
  activities: 'Activity deleted.',
};

function DeleteHost({ request, onClose }: { request: DeleteRequest; onClose: () => void }) {
  const remove = useDelete(request.kind);
  const toast = useToast();
  return (
    <ConfirmDialog
      kind={request.kind}
      id={request.id}
      name={request.name}
      onClose={onClose}
      onConfirm={async () => {
        request.onDeleted?.();
        await remove.mutateAsync(request.id);
        toast(DONE[request.kind]);
      }}
    />
  );
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormRequest | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [toDelete, setToDelete] = useState<DeleteRequest | null>(null);

  const openForm = useCallback((request: FormRequest) => {
    setFormKey((k) => k + 1);
    setForm(request);
  }, []);
  const close = useCallback(() => setForm(null), []);
  const ui = useMemo(() => ({ openForm, confirmDelete: setToDelete }), [openForm]);

  let title = '';
  let body: ReactNode = null;
  if (form) {
    if (form.kind === 'activity') title = form.record ? 'Edit activity' : 'Log activity';
    else title = `${form.record ? 'Edit' : 'Add'} ${TITLES[form.kind]}`;
    if (form.kind === 'organization') body = <OrganizationForm key={formKey} record={form.record} onDone={close} />;
    if (form.kind === 'contact')
      body = <ContactForm key={formKey} record={form.record} defaults={form.defaults} onDone={close} />;
    if (form.kind === 'deal')
      body = <DealForm key={formKey} record={form.record} defaults={form.defaults} onDone={close} />;
    if (form.kind === 'activity')
      body = <ActivityForm key={formKey} record={form.record} link={form.link} onDone={close} />;
  }

  return (
    <UiContext.Provider value={ui}>
      {children}
      <SidePanel open={!!form} title={title} onClose={close}>
        {body}
      </SidePanel>
      {toDelete && (
        <DeleteHost key={`${toDelete.kind}-${toDelete.id}`} request={toDelete} onClose={() => setToDelete(null)} />
      )}
    </UiContext.Provider>
  );
}

export const useUi = () => useContext(UiContext);
