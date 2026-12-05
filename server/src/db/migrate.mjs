import { withDatabaseTransaction } from './database.mjs';
import { applyMigrations } from './migrations.mjs';

try {
  await withDatabaseTransaction(applyMigrations);
  console.log('ClubFlow migrations are up to date.');
} catch (error) {
  console.error('ClubFlow migration failed.', error.message);
  process.exitCode = 1;
}
