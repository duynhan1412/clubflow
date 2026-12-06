// C2 — docs/api/01-session.md: sign in, read the current user, sign out.
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { query } from '../db/pool.mjs';
import { ApiError } from '../http/errors.mjs';
import {
  readObjectBody,
  readQuery,
  requireNoBody,
  throwIfAny,
} from '../http/validate.mjs';
import { authenticate, signToken } from '../middleware/auth.mjs';

// Compared when the e-mail is unknown, so both refusals take the same time and give the same answer.
const unknownAccountHash = bcrypt.hashSync('clubflow-unknown-account', 10);

const invalidCredentials = () =>
  new ApiError(
    401,
    'INVALID_CREDENTIALS',
    'The email or password is incorrect.',
  );

export const sessionRouter = Router();

sessionRouter.post('/session', async (req, res) => {
  readQuery(req);
  const fieldErrors = {};
  const body = readObjectBody(req, ['email', 'password'], fieldErrors);
  if (typeof body.email !== 'string' || !body.email.trim())
    fieldErrors.email = 'Enter your email.';
  if (typeof body.password !== 'string' || !body.password)
    fieldErrors.password = 'Enter your password.';
  throwIfAny(fieldErrors);

  const { rows } = await query(
    'SELECT id, name, role, password_hash FROM accounts WHERE email = $1',
    [body.email.trim().toLowerCase()],
  );
  const account = rows[0];
  const matches = await bcrypt.compare(
    body.password,
    account?.password_hash ?? unknownAccountHash,
  );
  if (!account || !matches) throw invalidCredentials();

  const user = { id: account.id, name: account.name, role: account.role };
  res.json({ token: signToken(user), user });
});

sessionRouter.get('/session', authenticate, (req, res) => {
  readQuery(req);
  res.json({ user: req.user });
});

sessionRouter.delete('/session', authenticate, (req, res) => {
  readQuery(req);
  requireNoBody(req);
  // Tokens are stateless; the client discards its copy.
  res.status(204).end();
});
