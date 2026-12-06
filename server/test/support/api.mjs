// Starts the real Express app on a free port and sends real HTTP requests to it.
import './setup.mjs';
import { after, before } from 'node:test';
import { createApp } from '../../src/app.mjs';
import { closePool } from '../../src/db/pool.mjs';
import { seedDemo } from '../../src/db/seed.mjs';

export const password = 'clubflow-demo';
export const emails = {
  exec: 'executive@clubflow.test',
  studentA: 'applicant-1@clubflow.test',
  studentB: 'applicant-2@clubflow.test',
  'int-content': 'interviewer-1@clubflow.test',
  'int-comms': 'interviewer-2@clubflow.test',
};

let server;
let baseUrl;

// Registers hooks for a test file: start the app once, close it and the pool at the end.
export function useApi() {
  before(async () => {
    await seedDemo();
    server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await closePool();
  });
}

// Restores the demo data (migrations, fixtures, demo CVs) so a test starts from the seed.
export const resetDemo = seedDemo;

export async function request(
  method,
  path,
  { token, body, form, headers = {} } = {},
) {
  const init = { method, headers: { ...headers } };
  if (token) init.headers.Authorization = `Bearer ${token}`;
  if (form) init.body = form;
  else if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    init.headers['Content-Type'] ??= 'application/json';
  }
  const response = await fetch(baseUrl + path, init);
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return {
    status: response.status,
    headers: response.headers,
    body: json,
    text,
  };
}

export async function signIn(name) {
  const response = await request('POST', '/api/session', {
    body: { email: emails[name], password },
  });
  if (response.status !== 200)
    throw new Error(`signing in as ${name} answered ${response.status}`);
  return response.body.token;
}

export function expectErrorShape(body) {
  const error = body?.error;
  return (
    error &&
    typeof error.code === 'string' &&
    typeof error.message === 'string' &&
    error.fieldErrors !== null &&
    typeof error.fieldErrors === 'object' &&
    Array.isArray(error.applicationIds)
  );
}
