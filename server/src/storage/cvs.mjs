// CV files under UPLOAD_DIR, each stored under a name the server makes up (<uuid>.pdf).
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../config/env.mjs';

const keyPattern = /^[A-Za-z0-9_-]+\.pdf$/;

function pathFor(key) {
  // Keys come from the database, but are still checked so no path can leave UPLOAD_DIR.
  if (!keyPattern.test(key)) throw new Error('Invalid CV storage key.');
  return join(config.uploadDir, key);
}

export async function saveCv(data) {
  await mkdir(config.uploadDir, { recursive: true });
  const key = `${randomUUID()}.pdf`;
  await writeFile(pathFor(key), data, { flag: 'wx' });
  return key;
}

export function readCv(key) {
  return readFile(pathFor(key));
}

export async function removeCv(key) {
  await rm(pathFor(key), { force: true });
}

export function isPdf(data) {
  return data.subarray(0, 5).toString('latin1') === '%PDF-';
}

// The original name, reduced to a safe file name for Content-Disposition. Never used as a path.
export function displayFilename(original) {
  const base = String(original ?? '')
    .split(/[\\/]/)
    .pop()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[-.]+|-+$/g, '');
  if (!base) return 'cv.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}
