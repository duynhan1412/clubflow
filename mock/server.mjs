// ClubFlow PA#3 mock API runner. Node built-ins only. See docs/api/README.md for the conventions.
//   PORT (default 3001), MOCK_MODE = normal | slow | error | empty (default normal),
//   MOCK_DATE = YYYY-MM-DD campaign-local "today" (default 2026-11-06).
import { createServer } from 'node:http';
import { createSeedData } from './data.mjs';
import { registerRoutes as campaignRoutes } from './routes/campaigns.mjs';
import { registerRoutes as interviewSetupRoutes } from './routes/interview-setup.mjs';
import { registerRoutes as scheduleRoutes } from './routes/schedules.mjs';
import {
  registerRoutes as sessionRoutes,
  userForToken,
} from './routes/session.mjs';
import { registerRoutes as applicationRoutes } from './routes/applications.mjs';
import { registerRoutes as interviewRoutes } from './routes/interviews.mjs';
import { registerRoutes as resultRoutes } from './routes/results.mjs';

const modes = { normal: 150, slow: 2000, error: 150, empty: 150 };
const mode = process.env.MOCK_MODE ?? 'normal';
if (!Object.hasOwn(modes, mode)) {
  console.error(
    `MOCK_MODE must be one of ${Object.keys(modes).join(', ')}; received "${mode}".`,
  );
  process.exit(1);
}
const port = Number(process.env.PORT ?? 3001);
const maxBodyBytes = 6 * 1024 * 1024;

const store = createSeedData();
const routes = [];
const register = (method, path, handler) => {
  const keys = [];
  const pattern = path.replace(/:(\w+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  routes.push({
    method,
    path,
    keys,
    regex: new RegExp(`^${pattern}$`),
    handler,
  });
};
for (const registerModule of [
  sessionRoutes,
  campaignRoutes,
  interviewSetupRoutes,
  applicationRoutes,
  scheduleRoutes,
  interviewRoutes,
  resultRoutes,
]) {
  registerModule(register);
}

const envelope = (status, code, message, fieldErrors = {}) => ({
  status,
  body: { error: { code, message, fieldErrors, applicationIds: [] } },
});

class RequestError extends Error {
  constructor(response) {
    super(response.body.error.message);
    this.response = response;
  }
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size <= maxBodyBytes) chunks.push(chunk);
    });
    request.on('end', () => {
      if (size > maxBodyBytes) {
        reject(
          new RequestError(
            envelope(
              400,
              'VALIDATION_FAILED',
              'The request body is too large.',
              { cv: 'The CV must be at most 5 MB.' },
            ),
          ),
        );
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
    request.on('error', reject);
  });
}

function parseMultipart(buffer, contentType) {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!boundary)
    throw new RequestError(
      envelope(400, 'VALIDATION_FAILED', 'The multipart boundary is missing.'),
    );
  const delimiter = Buffer.from(`--${boundary[1] ?? boundary[2]}`);
  const fields = {};
  const files = {};
  let position = buffer.indexOf(delimiter);
  while (position !== -1) {
    const start = position + delimiter.length;
    if (buffer.subarray(start, start + 2).toString() === '--') break;
    const next = buffer.indexOf(delimiter, start);
    if (next === -1) break;
    const part = buffer.subarray(start + 2, next - 2); // skip CRLF after delimiter and before the next one
    const split = part.indexOf('\r\n\r\n');
    if (split !== -1) {
      const head = part.subarray(0, split).toString('utf8');
      const data = part.subarray(split + 4);
      const name = /name="([^"]*)"/i.exec(head)?.[1];
      const filename = /filename="([^"]*)"/i.exec(head)?.[1];
      if (name !== undefined) {
        if (filename !== undefined) {
          files[name] = {
            filename,
            contentType: /content-type:\s*([^\r\n]+)/i.exec(head)?.[1] ?? '',
            data: Buffer.from(data),
          };
        } else {
          (fields[name] ??= []).push(data.toString('utf8'));
        }
      }
    }
    position = next;
  }
  return { fields, files };
}

async function parseBody(request) {
  const buffer = await readBody(request);
  if (!buffer.length) return undefined;
  const contentType = request.headers['content-type'] ?? '';
  if (/^multipart\/form-data/i.test(contentType))
    return parseMultipart(buffer, contentType);
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    throw new RequestError(
      envelope(400, 'VALIDATION_FAILED', 'The request body is not valid JSON.'),
    );
  }
}

// Empty mode: every JSON array becomes [], objects and scalars stay.
function emptyLists(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object' && !Buffer.isBuffer(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, emptyLists(item)]),
    );
  }
  return value;
}

async function route(request, url) {
  if (
    mode === 'error' &&
    !(request.method === 'POST' && url.pathname === '/api/session')
  ) {
    return envelope(
      500,
      'MOCK_UNAVAILABLE',
      'The mock API is in error mode. Restart it in normal mode and choose Retry.',
    );
  }
  const candidates = routes.filter((item) => item.regex.test(url.pathname));
  if (!candidates.length)
    return envelope(404, 'NOT_FOUND', 'No API endpoint matches this path.');
  const match = candidates.find((item) => item.method === request.method);
  if (!match)
    return envelope(
      405,
      'METHOD_NOT_ALLOWED',
      `Use ${candidates.map((item) => item.method).join(' or ')} for this path.`,
    );

  const values = match.regex.exec(url.pathname).slice(1);
  const params = Object.fromEntries(
    match.keys.map((key, index) => [key, decodeURIComponent(values[index])]),
  );
  const token = /^Bearer\s+(.+)$/i
    .exec(request.headers.authorization ?? '')?.[1]
    ?.trim();
  const user = token ? userForToken(store, token) : null;
  const body = await parseBody(request);
  return match.handler({
    store,
    user,
    params,
    query: url.searchParams,
    body,
    mode,
    headers: request.headers,
  });
}

function send(response, result) {
  const headers = { ...(result.headers ?? {}) };
  let payload;
  if (result.body === undefined || result.status === 204) {
    payload = undefined;
  } else if (Buffer.isBuffer(result.body) || typeof result.body === 'string') {
    payload = result.body;
  } else {
    payload = JSON.stringify(
      mode === 'empty' ? emptyLists(result.body) : result.body,
    );
    headers['Content-Type'] ??= 'application/json';
  }
  response.writeHead(result.status, headers);
  response.end(payload);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  let result;
  try {
    result = await route(request, url);
  } catch (caught) {
    if (caught instanceof RequestError) {
      result = caught.response;
    } else {
      console.error(caught);
      result = envelope(
        500,
        'INTERNAL_ERROR',
        'The mock API failed to handle this request.',
      );
    }
  }
  await new Promise((resolve) => setTimeout(resolve, modes[mode]));
  send(response, result);
  console.log(
    `${request.method} ${url.pathname}${url.search} ${result.status}`,
  );
});

server.listen(port, () => {
  console.log(
    `ClubFlow mock API on http://localhost:${port} (MOCK_MODE=${mode}, MOCK_DATE=${process.env.MOCK_DATE ?? '2026-11-06'})`,
  );
});
