import { useId, type ReactNode } from 'react';
import type { FieldError, FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from '../../api/client';

/** A labelled field with its message underneath (R2.3). */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: FieldError | { message?: string };
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId : undefined })}
      {error?.message && (
        <div className="field-error" id={errorId}>
          {error.message}
        </div>
      )}
    </div>
  );
}

export function FieldMessage({ error, id }: { error?: { message?: string }; id?: string }) {
  if (!error?.message) return null;
  return (
    <div className="field-error" id={id}>
      {error.message}
    </div>
  );
}

/**
 * Put the backend's per-field messages under their fields. Returns a message for
 * the top of the form when the error isn't about a field the form shows.
 */
export function applyServerErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  fields: string[],
): string | null {
  if (error instanceof ApiError) {
    let placed = false;
    for (const [field, message] of Object.entries(error.fields)) {
      if (fields.includes(field)) {
        form.setError(field as Path<T>, { type: 'server', message });
        placed = true;
      }
    }
    return placed ? null : error.message;
  }
  return "Saving didn't work. Try again.";
}

export function FormActions({
  onCancel,
  submitting,
  label,
}: {
  onCancel: () => void;
  submitting: boolean;
  label: string;
}) {
  return (
    <div className="form-actions">
      <button type="button" className="btn" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="btn primary" disabled={submitting}>
        {label}
      </button>
    </div>
  );
}
