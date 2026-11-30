/** The same cases as backend/tests/test_validation.py. */
import {
  activitySchema,
  contactSchema,
  dealSchema,
  organizationSchema,
  toDealPayload,
  toOrganizationPayload,
} from './validation';

const fieldErrors = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

const org = { name: 'Northwind Ltd', website: '', industry: '', notes: '' };
const contact = { name: 'Dana', email: '', phone: '', job_title: '', organization_id: null, status: 'Lead' as const };
const deal = {
  name: 'Fleet',
  organization_id: 1,
  contact_id: null,
  stage: 'New' as const,
  value: '1000',
  probability: '',
  close_date: '',
};
const activity = {
  type: 'Note' as const,
  description: 'Spoke',
  occurred_at: '2026-11-18T10:00',
  follow_up_date: '',
  done: false,
};

describe('required text, blank after trimming', () => {
  it('rejects names', () => {
    expect(fieldErrors(organizationSchema.safeParse({ ...org, name: '   ' })).name).toBe('Enter a name.');
    expect(fieldErrors(contactSchema.safeParse({ ...contact, name: ' ' })).name).toBe('Enter a name.');
    expect(fieldErrors(dealSchema({ organizationRequired: true }).safeParse({ ...deal, name: ' ' })).name).toBe(
      'Enter a name.',
    );
  });
  it('rejects a blank activity description', () => {
    expect(fieldErrors(activitySchema.safeParse({ ...activity, description: '  ' })).description).toBe(
      'Enter a description.',
    );
  });
  it('trims what it sends', () => {
    expect(toOrganizationPayload({ ...org, name: '  Northwind Ltd ', website: '   ', industry: ' Retail ' })).toEqual({
      name: 'Northwind Ltd',
      website: null,
      industry: 'Retail',
      notes: null,
    });
  });
});

describe('email', () => {
  it('must look like an email if given', () => {
    expect(fieldErrors(contactSchema.safeParse({ ...contact, email: 'not-an-email' })).email).toBe(
      'Enter an email address like name@company.com.',
    );
    expect(contactSchema.safeParse({ ...contact, email: ' a@b.co ' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...contact, email: '' }).success).toBe(true);
  });
});

describe('enums', () => {
  it('checks status', () => expect(contactSchema.safeParse({ ...contact, status: 'Friend' }).success).toBe(false));
  it('checks stage', () =>
    expect(dealSchema({ organizationRequired: true }).safeParse({ ...deal, stage: 'Maybe' }).success).toBe(false));
  it('checks activity type and refuses stage_change', () => {
    expect(activitySchema.safeParse({ ...activity, type: 'stage_change' }).success).toBe(false);
  });
});

describe('deal value and probability', () => {
  const schema = dealSchema({ organizationRequired: true });
  it.each(['-1', '1.5', 'abc'])('rejects value %s', (value) => {
    expect(fieldErrors(schema.safeParse({ ...deal, value })).value).toBe('Enter a whole number of dollars, 0 or more.');
  });
  it('requires a value', () =>
    expect(fieldErrors(schema.safeParse({ ...deal, value: '' })).value).toBe('Enter a value in US dollars.'));
  it('accepts 0 and whole numbers', () => {
    expect(schema.safeParse({ ...deal, value: '0' }).success).toBe(true);
    expect(schema.safeParse({ ...deal, value: '2500.0' }).success).toBe(true);
  });
  it.each(['-1', '101', '33.3'])('rejects probability %s', (probability) => {
    expect(fieldErrors(schema.safeParse({ ...deal, probability })).probability).toBe(
      'Enter a whole percent from 0 to 100.',
    );
  });
  it('allows a blank probability, sent as null', () => {
    expect(schema.safeParse({ ...deal, probability: '' }).success).toBe(true);
    expect(toDealPayload({ ...deal, probability: '' }).probability).toBeNull();
    expect(toDealPayload({ ...deal, value: '2500.0' }).value).toBe(2500);
  });
});

describe('deal organization (concern 8)', () => {
  it('is required when adding', () => {
    expect(
      fieldErrors(dealSchema({ organizationRequired: true }).safeParse({ ...deal, organization_id: null }))
        .organization_id,
    ).toBe('Choose an organization.');
  });
  it('can stay empty when editing a deal that lost it', () => {
    expect(dealSchema({ organizationRequired: false }).safeParse({ ...deal, organization_id: null }).success).toBe(
      true,
    );
  });
});
