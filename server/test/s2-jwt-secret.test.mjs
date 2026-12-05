import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import './support/setup.mjs';

const serverDirectory = fileURLToPath(new URL('..', import.meta.url));

function freePort() {
  return new Promise((resolve) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

// Starts `npm start`'s entry point with extra environment values. An empty value is not
// overridden by server/.env, so JWT_SECRET='' means "no secret".
function startServer(env) {
  const child = spawn(process.execPath, ['src/server.mjs'], {
    cwd: serverDirectory,
    env: { ...process.env, ...env },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const exited = new Promise((resolve) =>
    child.on('exit', (code) => resolve(code)),
  );
  return { child, exited, output: () => output };
}

test('S2 the server stops with a message when JWT_SECRET is missing', async () => {
  const port = await freePort();
  const server = startServer({ JWT_SECRET: '', PORT: String(port) });
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve('still running'), 5000),
  );
  const code = await Promise.race([server.exited, timeout]);
  if (code === 'still running') server.child.kill();
  assert.notEqual(
    code,
    'still running',
    'the server kept running without JWT_SECRET',
  );
  assert.notEqual(code, 0);
  assert.match(server.output(), /JWT_SECRET/);
});

test('S2 the server starts and answers with JWT_SECRET set', async () => {
  const port = await freePort();
  const server = startServer({
    JWT_SECRET: 'a-test-only-signing-key-0123456789',
    PORT: String(port),
  });
  try {
    let response;
    for (let attempt = 0; attempt < 50 && !response; attempt += 1) {
      response = await fetch(`http://127.0.0.1:${port}/api/session`).catch(
        () => undefined,
      );
      if (!response) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.ok(response, `no answer: ${server.output()}`);
    assert.equal(response.status, 401);
  } finally {
    server.child.kill();
    await server.exited;
  }
});
