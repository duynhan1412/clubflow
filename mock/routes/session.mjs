// C2 session handlers (docs/api/01-session.md). The demo token is stateless so it survives mock restarts.
const tokenPrefix = 'clubflow-demo.';

function error(status, code, message, fieldErrors = {}) {
  return {
    status,
    body: { error: { code, message, fieldErrors, applicationIds: [] } },
  };
}

function safeUser(account) {
  return { id: account.id, name: account.name, role: account.role };
}

function queryError(query) {
  const keys = [...(query?.keys?.() ?? [])];
  if (keys.length) {
    return error(
      400,
      'VALIDATION_FAILED',
      'Check the highlighted fields.',
      Object.fromEntries(
        keys.map((key) => [
          `query.${key}`,
          'This query parameter is not supported.',
        ]),
      ),
    );
  }
}

export function tokenForAccount(account) {
  return `${tokenPrefix}${account.id}`;
}

// Used by the runner to resolve `Authorization: Bearer <token>` to a user, or null.
export function userForToken(store, token) {
  if (typeof token !== 'string' || !token.startsWith(tokenPrefix)) return null;
  const account = store.accounts.find(
    (item) => item.id === token.slice(tokenPrefix.length),
  );
  return account ? safeUser(account) : null;
}

function signIn({ store, query, body }) {
  const refusal = queryError(query);
  if (refusal) return refusal;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return error(400, 'VALIDATION_FAILED', 'Send email and password as JSON.');
  }
  const fieldErrors = {};
  for (const key of Object.keys(body)) {
    if (key !== 'email' && key !== 'password')
      fieldErrors[key] = 'This field is not supported.';
  }
  if (typeof body.email !== 'string' || !body.email.trim())
    fieldErrors.email = 'Enter your email.';
  if (typeof body.password !== 'string' || !body.password)
    fieldErrors.password = 'Enter your password.';
  if (Object.keys(fieldErrors).length)
    return error(
      400,
      'VALIDATION_FAILED',
      'Check the highlighted fields.',
      fieldErrors,
    );

  const email = body.email.trim().toLowerCase();
  const account = store.accounts.find(
    (item) =>
      item.email.toLowerCase() === email && item.password === body.password,
  );
  if (!account)
    return error(
      401,
      'INVALID_CREDENTIALS',
      'The email or password is incorrect.',
    );
  return {
    status: 200,
    body: { token: tokenForAccount(account), user: safeUser(account) },
  };
}

function requireUser(handle) {
  return (context) => {
    const refusal = queryError(context.query);
    if (refusal) return refusal;
    if (!context.user)
      return error(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    return handle(context);
  };
}

export function registerRoutes(register) {
  register('POST', '/api/session', signIn);
  register(
    'GET',
    '/api/session',
    requireUser(({ user }) => ({ status: 200, body: { user } })),
  );
  register(
    'DELETE',
    '/api/session',
    requireUser(() => ({ status: 204 })),
  );
}
