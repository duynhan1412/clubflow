import { readdir, readFile } from 'node:fs/promises';

const directory = new URL('../../migrations/', import.meta.url);
const bootstrap = '000-schema-migrations.sql';

export async function applyMigrations(client) {
  const { rows } = await client.query(
    "SELECT to_regclass('schema_migrations') AS migrations",
  );
  if (!rows[0].migrations) {
    await client.query(await readFile(new URL(bootstrap, directory), 'utf8'));
  }

  const applied = await client.query('SELECT version FROM schema_migrations');
  const versions = new Set(applied.rows.map(({ version }) => version));
  const files = (await readdir(directory))
    .filter((file) => /^\d{3}-[a-z-]+\.sql$/.test(file))
    .sort();

  for (const file of files) {
    const version = file.slice(0, 3);
    if (versions.has(version)) continue;
    if (file !== bootstrap) {
      await client.query(await readFile(new URL(file, directory), 'utf8'));
    }
    await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [
      version,
    ]);
  }
}
