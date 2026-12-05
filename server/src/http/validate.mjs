// Request checks shared by routes. Each throws the shared 400 error with one message per field.
import { validationError } from './errors.mjs';

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Refuses query parameters outside `allowed` and repeated parameters. Returns the single values.
export function readQuery(req, allowed = []) {
  const fieldErrors = {};
  const values = {};
  for (const [name, value] of Object.entries(req.query)) {
    if (!allowed.includes(name))
      fieldErrors[`query.${name}`] = 'This query parameter is not supported.';
    else if (typeof value !== 'string')
      fieldErrors[`query.${name}`] = 'Send this parameter once.';
    else values[name] = value;
  }
  if (Object.keys(fieldErrors).length) throw validationError(fieldErrors);
  return values;
}

export function requireNoBody(req) {
  const body = req.body;
  if (body !== undefined && !(isRecord(body) && !Object.keys(body).length)) {
    throw validationError({ body: 'Omit the request body.' });
  }
}

// Requires a JSON object body whose keys are all in `allowed`.
export function readObjectBody(req, allowed) {
  if (!isRecord(req.body))
    throw validationError({ body: 'Send a JSON object.' });
  const fieldErrors = {};
  for (const key of Object.keys(req.body)) {
    if (!allowed.includes(key))
      fieldErrors[key] = 'This field is not supported.';
  }
  if (Object.keys(fieldErrors).length) throw validationError(fieldErrors);
  return req.body;
}

export function throwIfAny(fieldErrors) {
  if (Object.keys(fieldErrors).length) throw validationError(fieldErrors);
}
