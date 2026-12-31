import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lintable = new Set(['.ts', '.tsx', '.js', '.jsx']);
const typecheckable = new Set(['.ts', '.tsx']);

function gitLines(args) {
  const output = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  return output
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
}

function changedFiles(stagedOnly) {
  if (stagedOnly) {
    return gitLines(['diff', '--cached', '--name-only', '--diff-filter=ACMR']);
  }
  const tracked = gitLines(['diff', '--name-only', '--diff-filter=ACMR', 'HEAD']);
  const untracked = gitLines(['ls-files', '--others', '--exclude-standard']);
  return [...new Set([...tracked, ...untracked])];
}

function parseArgs(argv) {
  const stagedOnly = argv.includes('--staged');
  const rest = argv.filter(arg => arg !== '--staged');
  const command = rest[0] === 'lint' || rest[0] === 'typecheck' ? rest[0] : 'all';
  const explicit = command === 'all' ? rest : rest.slice(1);
  return { stagedOnly, command, explicit };
}

function selectFiles({ stagedOnly, explicit }) {
  const source = explicit.length > 0 ? explicit : changedFiles(stagedOnly);
  return source.filter(file => existsSync(resolve(root, file)));
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) {
    console.error(result.error.message);
    return 1;
  }
  return result.status ?? 1;
}

function restage(files) {
  const staged = new Set(gitLines(['diff', '--cached', '--name-only', '--diff-filter=ACMR']));
  const updates = files.filter(file => staged.has(file));
  if (updates.length === 0) {
    return;
  }
  execFileSync('git', ['add', '--', ...updates], { cwd: root });
}

function lint(files) {
  const targets = files.filter(file => lintable.has(extname(file)));
  if (targets.length === 0) {
    console.log('lint: no files to check');
    return 0;
  }
  const status = run('pnpm', ['exec', 'eslint', '--fix', ...targets]);
  restage(targets);
  return status;
}

function typecheck(files) {
  const targets = files.filter(file => typecheckable.has(extname(file)));
  if (targets.length === 0) {
    console.log('typecheck: no files to check');
    return 0;
  }
  const owned = new Set(targets.map(file => resolve(root, file)));
  const dir = mkdtempSync(join(tmpdir(), 'cria-typecheck-'));
  const configPath = join(dir, 'tsconfig.json');
  writeFileSync(
    configPath,
    JSON.stringify(
      {
        extends: resolve(root, 'tsconfig.json'),
        compilerOptions: {
          noEmit: true,
          baseUrl: root,
          typeRoots: [resolve(root, 'node_modules/@types')],
          paths: {
            '@/*': ['src/*'],
            '*': ['src/*'],
          },
        },
        include: [resolve(root, 'src/**/*.d.ts')],
        files: targets.map(file => resolve(root, file)),
      },
      null,
      2,
    ),
  );
  try {
    const result = spawnSync(
      'pnpm',
      ['exec', 'tsc', '--noEmit', '--pretty', 'false', '-p', configPath],
      { cwd: root, encoding: 'utf8' },
    );
    if (result.error) {
      console.error(result.error.message);
      return 1;
    }
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    const ownedErrors = output.split('\n').filter(line => {
      const match = line.match(/^(.*)\(\d+,\d+\): error TS/);
      if (!match) {
        return false;
      }
      return owned.has(resolve(root, match[1]));
    });
    if (ownedErrors.length > 0) {
      console.error(ownedErrors.join('\n'));
      return 1;
    }
    return 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const parsed = parseArgs(process.argv.slice(2));
const files = selectFiles(parsed);
let status = 0;
if (parsed.command === 'lint' || parsed.command === 'all') {
  status = lint(files);
}
if (status === 0 && (parsed.command === 'typecheck' || parsed.command === 'all')) {
  status = typecheck(files);
}
process.exit(status);
