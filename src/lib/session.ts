import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'et_sid';
const MAX_AGE = 60 * 60 * 24 * 180; // six months
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidSessionId(value: string | undefined | null): value is string {
  return !!value && UUID.test(value);
}

/** The visitor's shortlist session, if they have one. Safe in server components. */
export async function readSessionId(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  return isValidSessionId(value) ? value : null;
}

/** Read the session, creating and persisting one when called from a route handler. */
export async function ensureSessionId(): Promise<string> {
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  if (isValidSessionId(value)) return value;
  const created = crypto.randomUUID();
  store.set(SESSION_COOKIE, created, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  });
  return created;
}
