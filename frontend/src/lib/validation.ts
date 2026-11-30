/**
 * Form rules matching the backend (R2.3), checked before sending.
 * Form values are strings as typed; `to*Payload` turns them into API bodies.
 */
import { z } from 'zod';
import { ACTIVITY_TYPES, CONTACT_STATUSES, STAGES } from './stages';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const requiredText = (message: string) => z.string().trim().min(1, message);
const optionalText = z.string();
const blankToNull = (s: string | null | undefined) => {
  const t = (s ?? '').trim();
  return t === '' ? null : t;
};
const idOrNull = z.number().int().nullable();

const wholeNumberString = (message: string, max?: number) =>
  z.string().refine((s) => {
    const t = s.trim();
    if (t === '') return true;
    if (!/^\d+(\.0+)?$/.test(t)) return false;
    return max === undefined || Number(t) <= max;
  }, message);

export const organizationSchema = z.object({
  name: requiredText('Enter a name.'),
  website: optionalText,
  industry: optionalText,
  notes: optionalText,
});
export type OrganizationValues = z.infer<typeof organizationSchema>;
export const toOrganizationPayload = (v: OrganizationValues) => ({
  name: v.name.trim(),
  website: blankToNull(v.website),
  industry: blankToNull(v.industry),
  notes: blankToNull(v.notes),
});

export const contactSchema = z.object({
  name: requiredText('Enter a name.'),
  email: z
    .string()
    .refine((s) => s.trim() === '' || EMAIL_RE.test(s.trim()), 'Enter an email address like name@company.com.'),
  phone: optionalText,
  job_title: optionalText,
  organization_id: idOrNull,
  status: z.enum(CONTACT_STATUSES, { message: 'Choose Lead, Qualified or Customer.' }),
});
export type ContactValues = z.infer<typeof contactSchema>;
export const toContactPayload = (v: ContactValues) => ({
  name: v.name.trim(),
  email: blankToNull(v.email),
  phone: blankToNull(v.phone),
  job_title: blankToNull(v.job_title),
  organization_id: v.organization_id,
  status: v.status,
});

const VALUE_MESSAGE = 'Enter a whole number of dollars, 0 or more.';
const PROBABILITY_MESSAGE = 'Enter a whole percent from 0 to 100.';

const dealBase = z.object({
  name: requiredText('Enter a name.'),
  organization_id: idOrNull,
  contact_id: idOrNull,
  stage: z.enum(STAGES, { message: 'Choose a stage.' }),
  value: z
    .string()
    .refine((s) => s.trim() !== '', 'Enter a value in US dollars.')
    .pipe(wholeNumberString(VALUE_MESSAGE)),
  probability: wholeNumberString(PROBABILITY_MESSAGE, 100),
  close_date: z.string(),
});

/**
 * A deal needs an organization when added. When edited, it can stay without one
 * only if it had already lost it (concern 8).
 */
export const dealSchema = (opts: { organizationRequired: boolean }) =>
  dealBase.superRefine((v, ctx) => {
    if (opts.organizationRequired && v.organization_id === null) {
      ctx.addIssue({ code: 'custom', path: ['organization_id'], message: 'Choose an organization.' });
    }
  });
export type DealValues = z.infer<typeof dealBase>;
export const toDealPayload = (v: DealValues) => ({
  name: v.name.trim(),
  organization_id: v.organization_id,
  contact_id: v.contact_id,
  stage: v.stage,
  value: Number(v.value.trim()),
  probability: v.probability.trim() === '' ? null : Number(v.probability.trim()),
  close_date: v.close_date || null,
});

export const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES, { message: 'Choose Note, Call or Email.' }),
  description: requiredText('Enter a description.'),
  occurred_at: z.string().min(1, 'Enter when it happened.'),
  follow_up_date: z.string(),
  done: z.boolean(),
});
export type ActivityValues = z.infer<typeof activitySchema>;
export const toActivityPayload = (v: ActivityValues) => ({
  type: v.type,
  description: v.description.trim(),
  occurred_at: v.occurred_at.length === 16 ? `${v.occurred_at}:00` : v.occurred_at,
  follow_up_date: v.follow_up_date || null,
  done: v.done,
});
