import { afterEach, describe, expect, it } from 'bun:test';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runInit } from './init';

const REPO_ROOT = resolve(import.meta.dir, '..');

function createTempStarterFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'outcode-init-test-'));
  mkdirSync(join(dir, 'apps', 'api', 'src'), { recursive: true });
  mkdirSync(join(dir, 'apps', 'web', 'src'), { recursive: true });
  mkdirSync(join(dir, 'apps', 'mobile', 'src'), { recursive: true });
  mkdirSync(join(dir, 'packages', 'shared', 'src'), { recursive: true });
  mkdirSync(join(dir, 'packages', 'ai', 'src'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });

  copyFileSync(join(REPO_ROOT, 'biome.json'), join(dir, 'biome.json'));
  copyFileSync(join(REPO_ROOT, '.gitignore'), join(dir, '.gitignore'));

  writeFileSync(
    join(dir, 'package.json'),
    `${JSON.stringify(
      {
        name: 'outcode-universal-starter',
        scripts: { dev: "bun --filter '@outcode/api' dev" },
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'apps', 'api', 'package.json'),
    `${JSON.stringify(
      { name: '@outcode/api', dependencies: { '@outcode/shared': 'workspace:*' } },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'apps', 'web', 'package.json'),
    `${JSON.stringify(
      { name: '@outcode/web', dependencies: { '@outcode/shared': 'workspace:*' } },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'apps', 'mobile', 'package.json'),
    `${JSON.stringify(
      { name: '@outcode/mobile', dependencies: { '@outcode/shared': 'workspace:*' } },
      null,
      2,
    )}\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'packages', 'shared', 'package.json'),
    `${JSON.stringify({ name: '@outcode/shared' }, null, 2)}\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'packages', 'ai', 'package.json'),
    `${JSON.stringify({ name: '@outcode/ai' }, null, 2)}\n`,
    'utf8',
  );
  writeFileSync(join(dir, 'docker-compose.yml'), 'services:\n', 'utf8');
  writeFileSync(join(dir, 'docs', 'handoff.md'), '# Handoff\n', 'utf8');

  return dir;
}

function runBiomeCheck(cwd: string): { exitCode: number; output: string } {
  const binDir = join(REPO_ROOT, 'node_modules', '.bin');
  const proc = Bun.spawnSync([process.execPath, 'x', 'biome', 'check', '.'], {
    cwd,
    env: {
      ...process.env,
      PATH: `${binDir}:${process.env.PATH ?? ''}`,
    },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    exitCode: proc.exitCode,
    output: `${proc.stdout.toString()}\n${proc.stderr.toString()}`,
  };
}

describe('scripts/init.ts — Proteções, Dry-Run e Conformidade Biome', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir && existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('modo --dry-run planeja alterações sem remover nem modificar arquivos', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    const plan = runInit(dir, ['--name', 'meu-cli', '--profile', 'cli-tool', '--dry-run']);

    expect(plan.dryRun).toBe(true);
    expect(plan.toRemove).toContain('apps/api');
    expect(plan.toRemove).toContain('packages/ai');
    expect(plan.toCreate).toContain('apps/cli');

    // Garante que nada foi apagado nem alterado no disco
    expect(existsSync(join(dir, 'apps', 'api'))).toBe(true);
    expect(existsSync(join(dir, 'packages', 'ai'))).toBe(true);
    expect(existsSync(join(dir, 'apps', 'cli'))).toBe(false);
    const rootPkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name: string };
    expect(rootPkg.name).toBe('outcode-universal-starter');
  });

  it('bloqueia reinicialização quando projeto já foi inicializado sem --force', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    runInit(dir, ['--name', 'acme-api', '--profile', 'api-only']);

    expect(() => runInit(dir, ['--name', 'outro-projeto', '--profile', 'cli-tool'])).toThrow(
      /já foi inicializado/i,
    );

    // Garante que apps/api não foi destruído
    expect(existsSync(join(dir, 'apps', 'api'))).toBe(true);
  });

  it('preserva histórico anterior do handoff quando reexecutado com --force', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    runInit(dir, ['--name', 'acme-api', '--profile', 'api-only']);
    writeFileSync(
      join(dir, 'docs', 'handoff.md'),
      '# Handoff\n\nDecisão crítica: manter gateway X.\n',
      'utf8',
    );

    runInit(dir, ['--name', 'acme-api', '--profile', 'api-only', '--force']);

    const handoff = readFileSync(join(dir, 'docs', 'handoff.md'), 'utf8');
    expect(handoff).toContain('Decisão crítica: manter gateway X.');
  });

  it('gera arquivos compatíveis com biome check . no perfil cli-tool', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    runInit(dir, ['--name', 'audit-cli', '--profile', 'cli-tool']);
    const biome = runBiomeCheck(dir);
    expect(biome.exitCode).toBe(0);
  });

  it('gera arquivos e imports ordenados compatíveis com biome check . no perfil worker-pipeline (com AI)', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    runInit(dir, ['--name', 'audit-worker', '--profile', 'worker-pipeline']);
    const biome = runBiomeCheck(dir);
    expect(biome.exitCode).toBe(0);
  });

  it('mantém conformidade com biome check . em apps/api após reescrita de namespace (ex: @audit-api/)', () => {
    const dir = createTempStarterFixture();
    tempDirs.push(dir);

    const exampleTargetDir = join(dir, 'apps', 'api', 'src', 'modules', '_example');
    mkdirSync(exampleTargetDir, { recursive: true });
    copyFileSync(
      join(REPO_ROOT, 'apps', 'api', 'src', 'modules', '_example', 'example.routes.ts'),
      join(exampleTargetDir, 'example.routes.ts'),
    );
    copyFileSync(
      join(REPO_ROOT, 'apps', 'api', 'src', 'modules', '_example', 'example.service.ts'),
      join(exampleTargetDir, 'example.service.ts'),
    );

    runInit(dir, ['--name', 'audit-api', '--profile', 'api-only', '--with-ai']);
    const biome = runBiomeCheck(dir);
    expect(biome.exitCode).toBe(0);
  });
});
