import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import {
  emails,
  expectErrorShape,
  password,
  request,
  signIn,
  useApi,
} from './support/api.mjs';

useApi();

const secret = process.env.JWT_SECRET;

test('C2 sign-in answers a JWT signed with JWT_SECRET that expires within 24 hours', async () => {
  const response = await request('POST', '/api/session', {
    body: { email: emails.exec, password },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.user, {
    id: 'executive-1',
    name: 'ClubFlow Demo Executive',
    role: 'Executive',
  });
  const claims = jwt.verify(response.body.token, secret, {
    algorithms: ['HS256'],
  });
  assert.ok(claims.exp - Math.floor(Date.now() / 1000) <= 24 * 60 * 60);
});

test('C2 an unknown e-mail and a wrong password get the same answer', async () => {
  const wrongPassword = await request('POST', '/api/session', {
    body: { email: emails.studentA, password: 'wrong-password' },
  });
  const unknownEmail = await request('POST', '/api/session', {
    body: { email: 'nobody@clubflow.test', password },
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.error.code, 'INVALID_CREDENTIALS');
  assert.deepEqual(unknownEmail.body, wrongPassword.body);
  assert.equal(unknownEmail.status, wrongPassword.status);
});

test('C2 sign-in with a blank or extra field gets 400 with a message per field', async () => {
  const response = await request('POST', '/api/session', {
    body: { email: ' ', password: 7, role: 'Executive' },
  });
  assert.equal(response.status, 400);
  assert.ok(expectErrorShape(response.body));
  assert.deepEqual(Object.keys(response.body.error.fieldErrors).sort(), [
    'email',
    'password',
    'role',
  ]);
});

test('C2 the current user is read from a valid token and sign-out answers 204', async () => {
  const token = await signIn('studentA');
  const session = await request('GET', '/api/session', { token });
  assert.equal(session.status, 200);
  assert.deepEqual(session.body, {
    user: { id: 'applicant-1', name: 'Nguyễn Thị Minh Anh', role: 'Applicant' },
  });
  const signOut = await request('DELETE', '/api/session', { token });
  assert.equal(signOut.status, 204);
});

test('C2 a missing, foreign, unsigned, expired or edited token gets 401', async () => {
  const token = await signIn('int-content');
  assert.equal((await request('GET', '/api/session', { token })).status, 200);

  const claims = jwt.decode(token);
  const [header, , signature] = token.split('.');
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const tokens = {
    missing: undefined,
    // A copy of the real claims (expiry included) signed with another key.
    'another secret': jwt.sign(claims, 'wrong-secret'),
    'alg none': `${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.`,
    expired: jwt.sign(
      { ...claims, exp: Math.floor(Date.now() / 1000) - 60 },
      secret,
    ),
    'edited payload': `${header}.${encode({ ...claims, role: 'Executive' })}.${signature}`,
  };
  for (const [name, bad] of Object.entries(tokens)) {
    const response = await request('GET', '/api/session', { token: bad });
    assert.equal(response.status, 401, name);
    assert.equal(response.body.error.code, 'UNAUTHENTICATED', name);
  }
});
