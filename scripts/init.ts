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

interface ParsedArgs {
  name: string;
  profile: ProjectProfile;
  withAi: boolean;
}

function printUsage(): void {
  const profiles = Object.keys(PROFILE_CONFIGS).join(', ');
  console.log(`
Uso:
  bun run init --name <nome-do-projeto> --profile <perfil> [--with-ai]

Perfis disponíveis:
  ${profiles}
`);
}

function parseCliArgs(argv: string[]): ParsedArgs {
  let name = '';
  let profile = '';
  let withAi = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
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
    }
  }

  const normalizedName = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!normalizedName) {
    console.error('[init] Erro: argumento --name <nome-do-projeto> é obrigatório.');
    printUsage();
    process.exit(1);
  }

  if (!profile || !(profile in PROFILE_CONFIGS)) {
    console.error(`[init] Erro: perfil inválido "${profile}".`);
    printUsage();
    process.exit(1);
  }

  return {
    name: normalizedName,
    profile: profile as ProjectProfile,
    withAi,
  };
}

function removeIfExists(targetPath: string): void {
  if (existsSync(targetPath)) {
    rmSync(targetPath, { recursive: true, force: true });
    console.log(`  [-] Removido: ${targetPath}`);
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

  const tsConfig = {
    extends: '../../tsconfig.base.json',
    include: ['src'],
  };

  const pascalName = toPascalCase(appName);
  const validateFn = `validate${pascalName}Payload`;

  const entrySource = [
    `import { type CreateExampleItemInput, createExampleItemSchema } from '@${projectNamespace}/shared';`,
    ...(includeAi ? [`import { createAIClient } from '@${projectNamespace}/ai';`] : []),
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
  writeFileSync(join(appDir, 'tsconfig.json'), `${JSON.stringify(tsConfig, null, 2)}\n`, 'utf8');
  writeFileSync(join(srcDir, 'index.ts'), entrySource, 'utf8');
  writeFileSync(join(srcDir, 'index.test.ts'), testSource, 'utf8');

  console.log(
    `  [+] Criado app especializado (com src/index.ts e src/index.test.ts): apps/${appName}`,
  );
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
        const updated = content.replaceAll('@outcode/', `@${projectNamespace}/`);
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
`;

  mkdirSync(join(rootDir, 'docs'), { recursive: true });
  writeFileSync(handoffPath, content, 'utf8');
}

function main(): void {
  const rootDir = resolve(import.meta.dir, '..');
  const { name, profile, withAi } = parseCliArgs(Bun.argv.slice(2));
  const config = PROFILE_CONFIGS[profile];
  const includeAi = withAi || config.defaultWithAi;

  console.log(
    `\n🚀 Inicializando "${name}" com perfil "${profile}" (AI: ${includeAi ? 'sim' : 'não'})...\n`,
  );

  const baseApps: Array<'api' | 'web' | 'mobile'> = ['api', 'web', 'mobile'];
  for (const baseApp of baseApps) {
    if (!config.keepApps.includes(baseApp)) {
      removeIfExists(join(rootDir, 'apps', baseApp));
    }
  }

  if (!includeAi) {
    removeIfExists(join(rootDir, 'packages', 'ai'));
  }

  if (!config.keepDockerCompose) {
    removeIfExists(join(rootDir, 'docker-compose.yml'));
  }

  for (const newApp of config.createApps) {
    ensureSpecializedApp(rootDir, newApp, name, includeAi);
  }

  rewriteNamespaces(join(rootDir, 'apps'), name);
  rewriteNamespaces(join(rootDir, 'packages'), name);

  const activeApps = [...config.keepApps, ...config.createApps];
  const primaryApp = activeApps[0] ?? 'api';
  updateRootPackageJson(rootDir, name, primaryApp);
  updateHandoff(rootDir, name, profile, includeAi, activeApps);

  console.log(`\n✔ Projeto "${name}" configurado com sucesso!`);
  console.log('  Próximos passos:');
  console.log('    bun install');
  console.log('    ./scripts/verify.sh\n');
}

main();
