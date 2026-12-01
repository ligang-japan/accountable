import { api, ApiError, parseError } from './client';

afterEach(() => vi.unstubAllGlobals());

const answer = (response: Response | Error) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (response instanceof Error) throw response;
      return response;
    }),
  );

describe('api', () => {
  it('says the app can’t be reached when the request fails', async () => {
    answer(new TypeError('Failed to fetch'));
    await expect(api('GET', '/deals')).rejects.toMatchObject({
      status: 0,
      message: 'Could not reach Accountable. Check that it is still running.',
    });
  });

  it('returns nothing for an empty answer', async () => {
    answer(new Response(null, { status: 204 }));
    await expect(api('DELETE', '/deals/1')).resolves.toBeUndefined();
  });

  it('turns an error with no body into a general message', async () => {
    answer(new Response('not json', { status: 400 }));
    await expect(api('GET', '/deals')).rejects.toMatchObject({ status: 400, message: "That didn't work. Try again." });
  });
});

describe('parseError', () => {
  it('keeps the first message per field and uses a message about no field for the form', () => {
    const error = parseError(422, {
      detail: [
        { loc: ['body', 'name'], msg: 'Value error, Name is required.' },
        { loc: ['body', 'name'], msg: 'A second message.' },
        { loc: ['body'], msg: 'Pick an organization or a contact.' },
      ],
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error.fields).toEqual({ name: 'Name is required.' });
    expect(error.message).toBe('Pick an organization or a contact.');
  });

  it('falls back to a field’s message, then a general one', () => {
    expect(parseError(422, { detail: [{ loc: ['body', 'value'] }] }).message).toBe('Check this field.');
    expect(parseError(422, { detail: [] }).message).toBe('Check the form and try again.');
  });

  it('uses a plain detail as the message', () => {
    expect(parseError(409, { detail: 'That deal is closed.' }).message).toBe('That deal is closed.');
  });
});
