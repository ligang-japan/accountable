/** Typed fetch for the backend's JSON API under /api. */

export class ApiError extends Error {
  status: number;
  /** Messages per field, from FastAPI's 422 body. */
  fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

interface ErrorItem {
  loc?: (string | number)[];
  msg?: string;
}

/** Turn a FastAPI error body into a message and per-field messages. */
export function parseError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    const loose: string[] = [];
    for (const item of detail as ErrorItem[]) {
      const field = item.loc && item.loc.length > 1 ? String(item.loc[item.loc.length - 1]) : null;
      const msg = (item.msg ?? 'Check this field.').replace(/^Value error, /, '');
      if (field && !(field in fields)) fields[field] = msg;
      else if (!field) loose.push(msg);
    }
    return new ApiError(status, loose[0] ?? Object.values(fields)[0] ?? 'Check the form and try again.', fields);
  }
  if (typeof detail === 'string') return new ApiError(status, detail);
  return new ApiError(
    status,
    status >= 500 ? 'Something went wrong on our side. Try again.' : "That didn't work. Try again.",
  );
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach Accountable. Check that it is still running.');
  }
  if (!response.ok) {
    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      /* no body */
    }
    throw parseError(response.status, parsed);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
