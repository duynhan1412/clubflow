import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serverDirectory } from './database.mjs';

export function demoUploadDirectory() {
  const serverPath = fileURLToPath(serverDirectory);
  const directory = resolve(
    serverPath,
    process.env.UPLOAD_DIR?.trim() || 'uploads',
  );
  const fromSource = relative(join(serverPath, 'src'), directory);
  if (
    !fromSource ||
    (!isAbsolute(fromSource) &&
      fromSource !== '..' &&
      !fromSource.startsWith(`..${sep}`))
  ) {
    throw new Error('UPLOAD_DIR must be outside server/src.');
  }
  return directory;
}

function createDemoPdf(applicationId) {
  const content = `BT /F1 18 Tf 54 740 Td (ClubFlow demo CV - ${applicationId}) Tj 0 -28 Td /F1 12 Tf (Fictional data for the ClubFlow classroom demo.) Tj ET\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf);
}

export async function stageDemoCvs(directory, applications) {
  await mkdir(directory, { recursive: true });
  const cvs = new Map();
  const newKeys = [];
  try {
    for (const { id } of applications) {
      const pdf = createDemoPdf(id);
      const digest = createHash('sha256').update(pdf).digest('hex');
      const key = `demo-${digest}.pdf`;
      const destination = join(directory, key);
      const existing = await lstat(destination).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      const temporaryPath = join(directory, `.seed-${randomUUID()}.tmp`);
      try {
        await writeFile(temporaryPath, pdf, { flag: 'wx' });
        await rename(temporaryPath, destination);
        if (!existing) newKeys.push(key);
      } finally {
        await rm(temporaryPath, { force: true });
      }
      cvs.set(id, { key, size: pdf.length });
    }
  } catch (error) {
    await removeCvs(
      directory,
      newKeys,
      'A newly staged CV could not be removed.',
    );
    throw error;
  }
  return cvs;
}

export async function removeObsoleteCvs(directory, keys) {
  await removeCvs(
    directory,
    keys,
    'Demo data restored. An obsolete CV could not be removed.',
  );
}

async function removeCvs(directory, keys, warning) {
  for (const key of keys) {
    if (!/^[a-zA-Z0-9_-]+\.pdf$/.test(key)) continue;
    try {
      await rm(join(directory, key), { force: true });
    } catch (error) {
      console.warn(warning, error.code);
    }
  }
}
