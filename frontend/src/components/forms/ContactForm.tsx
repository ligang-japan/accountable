import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useOrganizations, useSave } from '../../api/hooks';
import type { Contact } from '../../api/types';
import { CONTACT_STATUSES } from '../../lib/stages';
import { contactSchema, toContactPayload, type ContactValues } from '../../lib/validation';
import Combobox from '../Combobox';
import { useToast } from '../Toast';
import { applyServerErrors, Field, FieldMessage, FormActions } from './Field';

function initialValues(record?: Contact, defaults?: { organization_id?: number | null }): ContactValues {
  if (record) {
    return {
      name: record.name,
      email: record.email ?? '',
      phone: record.phone ?? '',
      job_title: record.job_title ?? '',
      organization_id: record.organization_id,
      status: record.status,
    };
  }
  return {
    name: '',
    email: '',
    phone: '',
    job_title: '',
    organization_id: defaults?.organization_id ?? null,
    status: 'Lead',
  };
}

export default function ContactForm({
  record,
  defaults,
  onDone,
}: {
  record?: Contact;
  defaults?: { organization_id?: number | null };
  onDone: () => void;
}) {
  const toast = useToast();
  const save = useSave<Contact>('contacts');
  const orgs = useOrganizations();
  const orgErrorId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: initialValues(record, defaults),
  });
  const { register, handleSubmit, formState, control } = form;
  const errors = formState.errors;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync({ id: record?.id, body: toContactPayload(values) });
      toast('Contact saved.');
      onDone();
    } catch (e) {
      setFormError(applyServerErrors(form, e, Object.keys(values)));
    }
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      {formError && <div className="form-error">{formError}</div>}
      <Field label="Name" error={errors.name}>
        {(p) => <input className="input" data-autofocus {...p} {...register('name')} />}
      </Field>
      <Field label="Status" error={errors.status}>
        {(p) => (
          <select className="select" {...p} {...register('status')}>
            {CONTACT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
      </Field>
      <div>
        <Controller
          control={control}
          name="organization_id"
          render={({ field }) => (
            <Combobox
              label="Organization"
              options={(orgs.data ?? []).map((o) => ({ id: o.id, label: o.name }))}
              value={field.value}
              onChange={field.onChange}
              noneLabel="No organization"
              invalid={!!errors.organization_id}
              errorId={orgErrorId}
            />
          )}
        />
        <FieldMessage error={errors.organization_id} id={orgErrorId} />
      </div>
      <Field label="Job title" error={errors.job_title}>
        {(p) => <input className="input" {...p} {...register('job_title')} />}
      </Field>
      <div className="form-row">
        <Field label="Email" error={errors.email}>
          {(p) => <input className="input" type="email" placeholder="name@company.com" {...p} {...register('email')} />}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <input className="input" type="tel" {...p} {...register('phone')} />}
        </Field>
      </div>
      <FormActions
        onCancel={onDone}
        submitting={formState.isSubmitting}
        label={record ? 'Save contact' : 'Add contact'}
      />
    </form>
  );
}
