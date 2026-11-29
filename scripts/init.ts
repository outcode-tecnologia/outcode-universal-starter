import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

export type ProjectProfile =
  | 'api-only'
  | 'web-saas'
  | 'web-static'
  | 'mobile-app'
  | 'mobile-standalone'
  | 'full-product'
  | 'cli-tool'
  | 'worker-pipeline'
  | 'browser-extension'
  | 'desktop-app'
  | 'mcp-server'
  | 'whatsapp-bot'
  | 'game-2d'
  | 'cms-plugin'
  | 'iot-firmware';

interface ProfileConfig {
  keepApps: Array<'api' | 'web' | 'mobile'>;
  createApps: string[];
  defaultWithAi: boolean;
  keepDockerCompose: boolean;
  description: string;
}

const PROFILE_CONFIGS: Record<ProjectProfile, ProfileConfig> = {
  'api-only': {
    keepApps: ['api'],
    createApps: [],
    defaultWithAi: false,
    keepDockerCompose: true,
    description: 'Backend API multi-tenant (Hono + Zod + Repository Pattern)',
  },
  'web-saas': {
    keepApps: ['api', 'web'],
    createApps: [],
    defaultWithAi: false,
    keepDockerCompose: true,
    description: 'SaaS Web completo (apps/api + apps/web)',
  },
  'web-static': {
    keepApps: ['web'],
    createApps: [],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Aplicação Web estática / landing / docs',
  },
  'mobile-app': {
    keepApps: ['api', 'mobile'],
    createApps: [],
    defaultWithAi: false,
    keepDockerCompose: true,
    description: 'App Mobile conectado a backend próprio (apps/api + apps/mobile)',
  },
  'mobile-standalone': {
    keepApps: ['mobile'],
    createApps: [],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'App Mobile offline-first / standalone',
  },
  'full-product': {
    keepApps: ['api', 'web', 'mobile'],
    createApps: ['worker'],
    defaultWithAi: true,
    keepDockerCompose: true,
    description: 'Produto completo (apps/api + apps/web + apps/mobile + apps/worker + packages/ai)',
  },
  'cli-tool': {
    keepApps: [],
    createApps: ['cli'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Ferramenta de linha de comando (apps/cli)',
  },
  'worker-pipeline': {
    keepApps: [],
    createApps: ['worker'],
    defaultWithAi: true,
    keepDockerCompose: true,
    description: 'Pipeline assíncrono e workers de fila (apps/worker + packages/ai)',
  },
  'browser-extension': {
    keepApps: [],
    createApps: ['extension'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Extensão de navegador Manifest V3 (apps/extension)',
  },
  'desktop-app': {
    keepApps: [],
    createApps: ['desktop'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Aplicação Desktop multiplataforma (apps/desktop)',
  },
  'mcp-server': {
    keepApps: [],
    createApps: ['mcp'],
    defaultWithAi: true,
    keepDockerCompose: true,
    description: 'Servidor Model Context Protocol (apps/mcp + packages/ai)',
  },
  'whatsapp-bot': {
    keepApps: [],
    createApps: ['whatsapp'],
    defaultWithAi: true,
    keepDockerCompose: true,
    description: 'Bot e automação WhatsApp (apps/whatsapp + packages/ai)',
  },
  'game-2d': {
    keepApps: [],
    createApps: ['game'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Jogo 2D browser/Bun (apps/game)',
  },
  'cms-plugin': {
    keepApps: [],
    createApps: ['plugin'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Plugin/módulo para CMS (apps/plugin)',
  },
  'iot-firmware': {
    keepApps: [],
    createApps: ['firmware'],
    defaultWithAi: false,
    keepDockerCompose: false,
    description: 'Firmware embarcado IoT e bridge de telemetria (apps/firmware)',
  },
};

export interface ParsedArgs {
  name: string;
  profile: ProjectProfile;
  withAi: boolean;
  dryRun: boolean;
  force: boolean;
  help: boolean;
}

export interface InitPlan {
  name: string;
  profile: ProjectProfile;
  includeAi: boolean;
  dryRun: boolean;
  toKeep: string[];
  toRemove: string[];
  toCreate: string[];
}

export class InitAlreadyInitializedError extends Error {
  constructor(currentName: string) {
    super(
      `Projeto "${currentName}" já foi inicializado anteriormente. Use --dry-run para pré-visualizar ou --force para sobrescrever conscientemente.`,
    );
    this.name = 'InitAlreadyInitializedError';
  }
}

export class InitArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InitArgumentError';
  }
}

function getUsageText(): string {
  const profiles = Object.keys(PROFILE_CONFIGS).join(', ');
  return `
Uso:
  bun run init --name <nome-do-projeto> --profile <perfil> [--with-ai] [--dry-run] [--force]

Opções:
  --with-ai   Preserva packages/ai no workspace
  --dry-run   Mostra o plano de criação/remoção sem alterar nenhum arquivo
  --force     Permite reinicializar um projeto já configurado preservando histórico do handoff

Perfis disponíveis:
  ${profiles}
`;
}

export function parseCliArgs(argv: string[]): ParsedArgs {
  let name = '';
  let profile = '';
  let withAi = false;
  let dryRun = false;
  let force = false;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--name') {
      name = argv[i + 1] ?? '';
      i++;
    } else if (arg?.startsWith('--name=')) {
      name = arg.slice('--name='.length);
    } else if (arg === '--profile') {
      profile = argv[i + 1] ?? '';
      i++;
    } else if (arg?.startsWith('--profile=')) {
      profile = arg.slice('--profile='.length);
    } else if (arg === '--with-ai') {
      withAi = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--force') {
      force = true;
    }
  }

  if (help) {
    return {
      name: '',
      profile: 'api-only',
      withAi,
      dryRun,
      force,
      help: true,
    };
  }

  const normalizedName = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!normalizedName) {
    throw new InitArgumentError('Argumento --name <nome-do-projeto> é obrigatório.');
  }

  if (!profile || !(profile in PROFILE_CONFIGS)) {
    throw new InitArgumentError(`Perfil inválido "${profile}".`);
  }

  return {
    name: normalizedName,
    profile: profile as ProjectProfile,
    withAi,
    dryRun,
    force,
    help: false,
  };
}

function removeIfExists(rootDir: string, relativePath: string): void {
  const targetPath = join(rootDir, relativePath);
  if (existsSync(targetPath)) {
    rmSync(targetPath, { recursive: true, force: true });
    console.log(`  [-] Removido: ${relativePath}`);
  }
}

function toPascalCase(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function ensureSpecializedApp(
  rootDir: string,
  appName: string,
  projectNamespace: string,
  includeAi: boolean,
): void {
  const appDir = join(rootDir, 'apps', appName);
  const srcDir = join(appDir, 'src');
  mkdirSync(srcDir, { recursive: true });

  const dependencies: Record<string, string> = {
    [`@${projectNamespace}/shared`]: 'workspace:*',
  };

  if (includeAi) {
    dependencies[`@${projectNamespace}/ai`] = 'workspace:*';
  }

  const pkgJson = {
    name: `@${projectNamespace}/${appName}`,
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'bun run src/index.ts',
      typecheck: 'tsc --noEmit',
      lint: 'biome check .',
      test: 'bun test',
    },
    dependencies,
  };

  const tsConfigContent = '{\n  "extends": "../../tsconfig.base.json",\n  "include": ["src"]\n}\n';

  const pascalName = toPascalCase(appName);
  const validateFn = `validate${pascalName}Payload`;

  const entrySource = [
    ...(includeAi ? [`import { createAIClient } from '@${projectNamespace}/ai';`] : []),
    `import { type CreateExampleItemInput, createExampleItemSchema } from '@${projectNamespace}/shared';`,
    '',
    `export function ${validateFn}(input: CreateExampleItemInput): CreateExampleItemInput {`,
    '  return createExampleItemSchema.parse(input);',
    '}',
    '',
    ...(includeAi
      ? [`export function init${pascalName}AI() {`, '  return createAIClient();', '}', '']
      : []),
    'if (import.meta.main) {',
    `  console.log('[@${projectNamespace}/${appName}] workspace pronto.');`,
    '}',
    '',
  ].join('\n');

  const testSource = [
    "import { describe, expect, it } from 'bun:test';",
    `import { ${validateFn} } from './index';`,
    '',
    `describe('@${projectNamespace}/${appName}', () => {`,
    "  it('valida payload base utilizando contrato Zod de shared', () => {",
    `    const result = ${validateFn}({ title: 'Smoke Test', status: 'draft' });`,
    "    expect(result.title).toBe('Smoke Test');",
    "    expect(result.status).toBe('draft');",
    '  });',
    '});',
    '',
  ].join('\n');

  writeFileSync(join(appDir, 'package.json'), `${JSON.stringify(pkgJson, null, 2)}\n`, 'utf8');
  writeFileSync(join(appDir, 'tsconfig.json'), tsConfigContent, 'utf8');
  writeFileSync(join(srcDir, 'index.ts'), entrySource, 'utf8');
  writeFileSync(join(srcDir, 'index.test.ts'), testSource, 'utf8');

  console.log(
    `  [+] Criado app especializado (com src/index.ts e src/index.test.ts): apps/${appName}`,
  );
}

function getImportGroup(specifier: string): number {
  if (specifier.startsWith('bun:') || specifier.startsWith('node:')) {
    return 0;
  }
  if (specifier.startsWith('.')) {
    return 2;
  }
  return 1;
}

function sortTopLevelImports(source: string): string {
  const lines = source.split('\n');
  const statements: Array<{ text: string; specifier: string; group: number }> = [];
  let cursor = 0;

  while (cursor < lines.length) {
    const line = lines[cursor] ?? '';
    if (!line.startsWith('import ')) {
      break;
    }

    const blockLines = [line];
    while (!blockLines[blockLines.length - 1]?.includes(' from ') && cursor + 1 < lines.length) {
      cursor++;
      blockLines.push(lines[cursor] ?? '');
    }

    const text = blockLines.join('\n');
    const match = text.match(/from\s+['"]([^'"]+)['"]\s*;?\s*$/);
    if (!match?.[1]) {
      return source;
    }

    const specifier = match[1];
    statements.push({
      text,
      specifier,
      group: getImportGroup(specifier),
    });
    cursor++;
  }

  if (statements.length <= 1) {
    return source;
  }

  const sorted = [...statements].sort((a, b) => {
    if (a.group !== b.group) {
      return a.group - b.group;
    }
    return a.specifier < b.specifier ? -1 : a.specifier > b.specifier ? 1 : 0;
  });

  const rest = lines.slice(cursor).join('\n');
  const sortedBlock = sorted.map((stmt) => stmt.text).join('\n');
  return rest.length > 0 ? `${sortedBlock}\n${rest}` : `${sortedBlock}\n`;
}

function wrapLongImportLines(source: string, maxLength = 100): string {
  return source
    .split('\n')
    .map((line) => {
      if (line.length <= maxLength) {
        return line;
      }
      const match = line.match(
        /^(import(?:\s+type)?)\s+\{\s*([^}]+)\s*\}\s+from\s+(['"][^'"]+['"]);?$/,
      );
      if (!match?.[1] || !match[2] || !match[3]) {
        return line;
      }
      const prefix = match[1];
      const specifiers = match[2]
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      const moduleRef = match[3];
      if (specifiers.length === 0) {
        return line;
      }
      return `${prefix} {\n${specifiers.map((item) => `  ${item},`).join('\n')}\n} from ${moduleRef};`;
    })
    .join('\n');
}

function rewriteNamespaces(dirPath: string, projectNamespace: string): void {
  if (!existsSync(dirPath)) return;

  const entries = readdirSync(dirPath);
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const fullPath = join(dirPath, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      rewriteNamespaces(fullPath, projectNamespace);
      continue;
    }

    if (entry === 'package.json' || entry.endsWith('.ts') || entry.endsWith('.tsx')) {
      const content = readFileSync(fullPath, 'utf8');
      if (content.includes('@outcode/')) {
        let updated = content.replaceAll('@outcode/', `@${projectNamespace}/`);
        if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
          updated = wrapLongImportLines(sortTopLevelImports(updated));
        }
        writeFileSync(fullPath, updated, 'utf8');
      }
    }
  }
}

function updateRootPackageJson(rootDir: string, projectName: string, primaryApp: string): void {
  const pkgPath = join(rootDir, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
    name: string;
    scripts?: Record<string, string>;
    [key: string]: unknown;
  };

  pkg.name = projectName;
  pkg.scripts = {
    ...(pkg.scripts ?? {}),
    dev: `bun --filter '@${projectName}/${primaryApp}' dev`,
  };

  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
}

function updateHandoff(
  rootDir: string,
  projectName: string,
  profile: ProjectProfile,
  includeAi: boolean,
  activeApps: string[],
): void {
  const handoffPath = join(rootDir, 'docs', 'handoff.md');
  const now = new Date().toISOString();
  const config = PROFILE_CONFIGS[profile];

  let previousNotes = '';
  if (existsSync(handoffPath)) {
    const existing = readFileSync(handoffPath, 'utf8').trim();
    const isDefaultStarterHandoff = existing.includes('outcode-universal-starter');
    if (existing.length > 0 && !isDefaultStarterHandoff) {
      previousNotes = `\n---\n\n## Histórico Anterior Preservado\n\n${existing}\n`;
    }
  }

  const content = `# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (\`AGENTS.md\`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, execute \`./scripts/verify.sh\` após sua última alteração e atualize este documento antes de passar o bastão.

---

## Fase Atual

- **Projeto:** \`${projectName}\`
- **Perfil inicializado:** \`${profile}\` (${config.description})
- **IA habilitada (\`packages/ai\`):** ${includeAi ? 'Sim' : 'Não'}
- **Apps ativos:** ${activeApps.map((app) => `\`apps/${app}\``).join(', ')}

---

## Último Agente / Modelo

- **Agente:** \`scripts/init.ts\` (Bootstrap automático)
- **Data / Hora:** ${now}

---

## Status do \`./scripts/verify.sh\`

- **Status:** \`PENDENTE\`
- **Ação recomendada:** Execute \`bun install && ./scripts/verify.sh\` após a inicialização para validar o workspace configurado.

---

## Últimas Alterações Realizadas

- Projeto inicializado a partir de \`outcode-universal-starter\` com \`--name ${projectName} --profile ${profile}${includeAi ? ' --with-ai' : ''}\`.
- Namespace interno renomeado de \`@outcode/*\` para \`@${projectName}/*\`.
- Workspaces não pertencentes ao perfil \`${profile}\` removidos.

---

## Próximos Passos Recomendados

1. Copiar \`.env.example\` para \`.env\` e ajustar variáveis do ambiente.
2. Rodar \`bun install\` e \`./scripts/verify.sh\`.
3. Criar o primeiro domínio real baseado em \`_example\` e remover \`_example\` antes de ativar \`/sdd:iniciar\`.
4. Executar \`/sdd:iniciar\` e iniciar features com \`/sdd:especificar\`.
${previousNotes}`;

  mkdirSync(join(rootDir, 'docs'), { recursive: true });
  writeFileSync(handoffPath, content, 'utf8');
}

function buildInitPlan(rootDir: string, args: ParsedArgs): InitPlan {
  const config = PROFILE_CONFIGS[args.profile];
  const includeAi = args.withAi || config.defaultWithAi;

  const toKeep: string[] = ['packages/shared'];
  const toRemove: string[] = [];
  const toCreate: string[] = config.createApps.map((appName) => `apps/${appName}`);

  const baseApps: Array<'api' | 'web' | 'mobile'> = ['api', 'web', 'mobile'];
  for (const baseApp of baseApps) {
    const relPath = `apps/${baseApp}`;
    if (config.keepApps.includes(baseApp)) {
      toKeep.push(relPath);
    } else if (existsSync(join(rootDir, relPath))) {
      toRemove.push(relPath);
    }
  }

  if (includeAi) {
    toKeep.push('packages/ai');
  } else if (existsSync(join(rootDir, 'packages', 'ai'))) {
    toRemove.push('packages/ai');
  }

  if (config.keepDockerCompose) {
    toKeep.push('docker-compose.yml');
  } else if (existsSync(join(rootDir, 'docker-compose.yml'))) {
    toRemove.push('docker-compose.yml');
  }

  return {
    name: args.name,
    profile: args.profile,
    includeAi,
    dryRun: args.dryRun,
    toKeep,
    toRemove,
    toCreate,
  };
}

function assertNotAlreadyInitialized(rootDir: string, force: boolean, dryRun: boolean): void {
  if (force || dryRun) {
    return;
  }

  const pkgPath = join(rootDir, 'package.json');
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { name?: string };
    if (pkg.name && pkg.name !== 'outcode-universal-starter') {
      throw new InitAlreadyInitializedError(pkg.name);
    }
  }

  if (existsSync(join(rootDir, 'sdd'))) {
    throw new InitAlreadyInitializedError('projeto com governança SDD ativa');
  }
}

export function runInit(rootDir: string, argv: string[]): InitPlan {
  const args = parseCliArgs(argv);
  if (args.help) {
    console.log(getUsageText());
    return {
      name: '',
      profile: 'api-only',
      includeAi: false,
      dryRun: true,
      toKeep: [],
      toRemove: [],
      toCreate: [],
    };
  }

  assertNotAlreadyInitialized(rootDir, args.force, args.dryRun);
  const plan = buildInitPlan(rootDir, args);

  if (args.dryRun) {
    console.log(`\n[DRY-RUN] Plano de inicialização para "${plan.name}" (${plan.profile}):`);
    console.log(`  Manter:   ${plan.toKeep.join(', ') || '(nenhum)'}`);
    console.log(`  Criar:    ${plan.toCreate.join(', ') || '(nenhum)'}`);
    console.log(`  Remover:  ${plan.toRemove.join(', ') || '(nenhum)'}`);
    console.log('  Nenhuma alteração foi escrita em disco.\n');
    return plan;
  }

  const config = PROFILE_CONFIGS[plan.profile];
  console.log(
    `\n🚀 Inicializando "${plan.name}" com perfil "${plan.profile}" (AI: ${plan.includeAi ? 'sim' : 'não'})...\n`,
  );

  for (const relPath of plan.toRemove) {
    removeIfExists(rootDir, relPath);
  }

  for (const newApp of config.createApps) {
    ensureSpecializedApp(rootDir, newApp, plan.name, plan.includeAi);
  }

  rewriteNamespaces(join(rootDir, 'apps'), plan.name);
  rewriteNamespaces(join(rootDir, 'packages'), plan.name);

  const activeApps = [...config.keepApps, ...config.createApps];
  const primaryApp = activeApps[0] ?? 'api';
  updateRootPackageJson(rootDir, plan.name, primaryApp);
  updateHandoff(rootDir, plan.name, plan.profile, plan.includeAi, activeApps);

  console.log(`\n✔ Projeto "${plan.name}" configurado com sucesso!`);
  console.log('  Próximos passos:');
  console.log('    bun install');
  console.log('    ./scripts/verify.sh\n');

  return plan;
}

if (import.meta.main) {
  const rootDir = resolve(import.meta.dir, '..');
  try {
    runInit(rootDir, Bun.argv.slice(2));
  } catch (error) {
    if (error instanceof InitArgumentError) {
      console.error(`[init] Erro: ${error.message}`);
      console.log(getUsageText());
      process.exit(1);
    }
    if (error instanceof InitAlreadyInitializedError) {
      console.error(`[init] BLOQUEADO: ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}
