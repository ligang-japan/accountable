import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSave } from '../../api/hooks';
import type { Organization } from '../../api/types';
import { organizationSchema, toOrganizationPayload, type OrganizationValues } from '../../lib/validation';
import { useToast } from '../Toast';
import { applyServerErrors, Field, FormActions } from './Field';

export default function OrganizationForm({ record, onDone }: { record?: Organization; onDone: () => void }) {
  const toast = useToast();
  const save = useSave<Organization>('organizations');
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: record?.name ?? '',
      website: record?.website ?? '',
      industry: record?.industry ?? '',
      notes: record?.notes ?? '',
    },
  });
  const { register, handleSubmit, formState } = form;
  const errors = formState.errors;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync({ id: record?.id, body: toOrganizationPayload(values) });
      toast('Organization saved.');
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
      <Field label="Industry" error={errors.industry}>
        {(p) => <input className="input" {...p} {...register('industry')} />}
      </Field>
      <Field label="Website" error={errors.website}>
        {(p) => <input className="input" placeholder="company.com" {...p} {...register('website')} />}
      </Field>
      <Field label="Notes" error={errors.notes}>
        {(p) => <textarea className="textarea" {...p} {...register('notes')} />}
      </Field>
      <FormActions
        onCancel={onDone}
        submitting={formState.isSubmitting}
        label={record ? 'Save organization' : 'Add organization'}
      />
    </form>
  );
}
