// Fails when a commit could have changed a test to make code pass (PA#6 W2.3).
// Usage: node checks/test-guard.mjs [base]   Checks every non-merge commit in base..HEAD (default origin/main).
//   1. An existing server test may only change in a commit that touches no application code.
//   2. That commit must say why, on a "Test-change:" line in its message.
//   3. No commit may add .skip, .only or .todo to a test.
import { execFileSync } from 'node:child_process';

const base = process.argv[2] ?? 'origin/main';
const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const isTest = (path) => path.startsWith('server/test/');
const isCode = (path) =>
  /^(server\/(src|migrations)|client\/(src|features))\//.test(path);

const commits = git('rev-list', '--reverse', '--no-merges', `${base}..HEAD`)
  .split('\n')
  .filter(Boolean);
const problems = [];

for (const commit of commits) {
  const [subject, ...body] = git('log', '-1', '--format=%s%n%b', commit).split(
    '\n',
  );
  const report = (message) =>
    problems.push(`${commit.slice(0, 7)} ${subject}\n    ${message}`);
  // --no-renames lists a moved test as a deletion plus an addition.
  const changes = git(
    'diff-tree',
    '--root',
    '--no-commit-id',
    '--name-status',
    '--no-renames',
    '-r',
    commit,
  )
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));

  const editedTests = changes
    .filter(([status, path]) => status !== 'A' && isTest(path))
    .map(([, path]) => path);
  if (editedTests.length) {
    const code = changes.map(([, path]) => path).filter(isCode);
    if (code.length)
      report(
        `changes existing tests (${editedTests.join(', ')}) together with code (${code.join(', ')})`,
      );
    if (!body.some((line) => /^Test-change: \S/.test(line)))
      report(
        `changes existing tests (${editedTests.join(', ')}) without a "Test-change:" reason`,
      );
  }

  const added = git('show', '--format=', '-U0', commit, '--', 'server/test')
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'));
  for (const line of added)
    if (/\b(test|it|describe)\.(skip|only|todo)\b/.test(line))
      report(`adds a disabled or exclusive test: ${line.slice(1).trim()}`);
}

if (problems.length) {
  console.error(`Test guard failed for ${base}..HEAD:\n${problems.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Test guard passed: ${commits.length} commits in ${base}..HEAD.`);
}
