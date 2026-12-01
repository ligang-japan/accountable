import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useContacts, useOrganizations, useSave } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { STAGES, USUAL_PROBABILITY, type Stage } from '../../lib/stages';
import { dealSchema, toDealPayload, type DealValues } from '../../lib/validation';
import Combobox from '../Combobox';
import { useToast } from '../Toast';
import { applyServerErrors, Field, FieldMessage, FormActions } from './Field';

export interface DealDefaults {
  stage?: Stage;
  organization_id?: number | null;
  contact_id?: number | null;
}

function initialValues(record?: Deal, defaults?: DealDefaults): DealValues {
  const stage: Stage = record?.stage ?? defaults?.stage ?? 'New';
  if (record) {
    return {
      name: record.name,
      organization_id: record.organization_id,
      contact_id: record.contact_id,
      stage,
      value: String(record.value),
      probability: String(record.probability),
      close_date: record.close_date ?? '',
    };
  }
  return {
    name: '',
    organization_id: defaults?.organization_id ?? null,
    contact_id: defaults?.contact_id ?? null,
    stage,
    value: '',
    probability: String(USUAL_PROBABILITY[stage]),
    close_date: '',
  };
}

export default function DealForm({
  record,
  defaults,
  onDone,
}: {
  record?: Deal;
  defaults?: DealDefaults;
  onDone: () => void;
}) {
  const toast = useToast();
  const save = useSave<Deal>('deals');
  const orgs = useOrganizations();
  const people = useContacts();
  const orgErrorId = useId();
  const contactErrorId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  // Whether the probability was typed by hand since the stage last changed.
  const probabilityTyped = useRef(false);

  // Concern 8: required when adding; a deal that already lost its organization may stay without one.
  const organizationRequired = !record || record.organization_id !== null;
  const form = useForm<DealValues>({
    resolver: zodResolver(dealSchema({ organizationRequired })),
    defaultValues: initialValues(record, defaults),
  });
  const { register, handleSubmit, formState, control, setValue } = form;
  const errors = formState.errors;
  const [orgId, contactId, stage] = useWatch({ control, name: ['organization_id', 'contact_id', 'stage'] });
  const closed = stage === 'Won' || stage === 'Lost';

  const contactOptions = useMemo(() => {
    const all = people.data ?? [];
    const list = orgId ? all.filter((c) => c.organization_id === orgId || c.id === contactId) : all;
    return list.map((c) => ({ id: c.id, label: c.name, sub: c.organization_name }));
  }, [people.data, orgId, contactId]);

  const saveDeal = async (values: DealValues) => {
    setFormError(null);
    try {
      const body: Record<string, unknown> = toDealPayload(values);
      // R3.3: with a stage change, the backend sets the usual probability unless one is typed.
      if (record && values.stage !== record.stage && !probabilityTyped.current) delete body.probability;
      await save.mutateAsync({ id: record?.id, body });
      toast('Deal saved.');
      onDone();
    } catch (e) {
      setFormError(applyServerErrors(form, e, Object.keys(values)));
    }
  };
  // Built at submit time, so the probability ref is only read then.
  const submit = (e: FormEvent<HTMLFormElement>) => handleSubmit(saveDeal)(e);

  return (
    <form className="form" onSubmit={submit} noValidate>
      {formError && <div className="form-error">{formError}</div>}
      <Field label="Name" error={errors.name}>
        {(p) => (
          <input
            className="input"
            data-autofocus
            placeholder="Organization – what you are selling"
            {...p}
            {...register('name')}
          />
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
              noneLabel={organizationRequired ? undefined : 'No organization'}
              placeholder="Choose an organization"
              invalid={!!errors.organization_id}
              errorId={orgErrorId}
            />
          )}
        />
        <FieldMessage error={errors.organization_id} id={orgErrorId} />
      </div>
      <div>
        <Controller
          control={control}
          name="contact_id"
          render={({ field }) => (
            <Combobox
              label="Main contact"
              options={contactOptions}
              value={field.value}
              onChange={field.onChange}
              noneLabel="No contact"
              invalid={!!errors.contact_id}
              errorId={contactErrorId}
            />
          )}
        />
        <FieldMessage error={errors.contact_id} id={contactErrorId} />
      </div>
      <div className="form-row">
        <Field label="Stage" error={errors.stage}>
          {(p) => (
            <select
              className="select"
              {...p}
              {...register('stage', {
                // R3.3: a new stage brings its usual probability.
                onChange: (e) => {
                  setValue('probability', String(USUAL_PROBABILITY[e.target.value as Stage]));
                  probabilityTyped.current = false;
                },
              })}
            >
              {STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Value (USD)" error={errors.value}>
          {(p) => <input className="input num" inputMode="numeric" placeholder="48000" {...p} {...register('value')} />}
        </Field>
      </div>
      <div className="form-row">
        <Field label="Probability (%)" error={errors.probability}>
          {(p) => (
            <input
              className="input num"
              inputMode="numeric"
              {...p}
              {...register('probability', {
                onChange: () => {
                  probabilityTyped.current = true;
                },
              })}
            />
          )}
        </Field>
        <Field label={closed ? 'Close date' : 'Expected close date'} error={errors.close_date}>
          {(p) => <input className="input" type="date" {...p} {...register('close_date')} />}
        </Field>
      </div>
      <p className="hint">
        Usual probability for {stage}: {USUAL_PROBABILITY[stage]}%.
        {closed ? ' Moving a deal to Won or Lost sets its close date to today unless you change it here.' : ''}
      </p>
      <FormActions onCancel={onDone} submitting={formState.isSubmitting} label={record ? 'Save deal' : 'Add deal'} />
    </form>
  );
}
