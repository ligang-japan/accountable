import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useSave } from '../../api/hooks';
import type { Activity } from '../../api/types';
import { toLocalInput } from '../../lib/dates';
import { ACTIVITY_TYPES, type ActivityType } from '../../lib/stages';
import { activitySchema, toActivityPayload, type ActivityValues } from '../../lib/validation';
import { useToast } from '../Toast';
import { applyServerErrors, Field, FormActions } from './Field';

export interface ActivityLink {
  contact_id?: number;
  deal_id?: number;
}

/** Log activity (R6.4): type, description, when (defaults to now), optional follow-up. */
export default function ActivityForm({
  record,
  link,
  onDone,
}: {
  record?: Activity;
  link?: ActivityLink;
  onDone: () => void;
}) {
  const toast = useToast();
  const save = useSave<Activity>('activities');
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ActivityValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: (record?.type as ActivityType) ?? 'Note',
      description: record?.description ?? '',
      occurred_at: toLocalInput(record?.occurred_at ?? new Date()),
      follow_up_date: record?.follow_up_date ?? '',
      done: record?.done ?? false,
    },
  });
  const { register, handleSubmit, formState, control } = form;
  const errors = formState.errors;
  const followUp = useWatch({ control, name: 'follow_up_date' });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const body = { ...toActivityPayload(values), ...(record ? {} : link) };
      await save.mutateAsync({ id: record?.id, body });
      toast(record ? 'Activity saved.' : 'Activity logged.');
      onDone();
    } catch (e) {
      setFormError(applyServerErrors(form, e, Object.keys(values)));
    }
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      {formError && <div className="form-error">{formError}</div>}
      <Field label="Type" error={errors.type}>
        {(p) => (
          <select className="select" {...p} {...register('type')}>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Description" error={errors.description}>
        {(p) => (
          <textarea
            className="textarea"
            data-autofocus
            placeholder="What happened, or what needs doing"
            {...p}
            {...register('description')}
          />
        )}
      </Field>
      <Field label="Date and time" error={errors.occurred_at}>
        {(p) => <input className="input" type="datetime-local" {...p} {...register('occurred_at')} />}
      </Field>
      <Field label="Follow-up date (optional)" error={errors.follow_up_date}>
        {(p) => <input className="input" type="date" {...p} {...register('follow_up_date')} />}
      </Field>
      {record && followUp && (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" {...register('done')} /> Follow-up done
        </label>
      )}
      <FormActions
        onCancel={onDone}
        submitting={formState.isSubmitting}
        label={record ? 'Save activity' : 'Log activity'}
      />
    </form>
  );
}
