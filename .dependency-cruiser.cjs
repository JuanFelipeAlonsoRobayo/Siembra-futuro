/**
 * Reglas de arquitectura de Siembra Futuro (ARQ-01, ARQ-02, ARQ-03).
 * Fuente: requerimientos/arquitectura.md §3. Se ejecuta con `npm run lint:arch`.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: 'dominio-puro',
      comment:
        'domain/ solo puede depender de su propio domain/ y de shared/kernel (sin Next.js, BD, IA ni I/O).',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/domain/' },
      to: { pathNot: ['^src/modules/$1/domain/', '^src/shared/kernel/'] },
    },
    {
      name: 'kernel-sin-dependencias',
      comment: 'shared/kernel es TypeScript puro: no importa paquetes npm ni módulos de Node.',
      severity: 'error',
      from: { path: '^src/shared/kernel/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-peer', 'core'] },
    },
    {
      name: 'aplicacion-sin-infraestructura',
      comment: 'application/ depende de domain/ y de puertos, nunca de infrastructure/.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/application/' },
      to: { path: ['^src/modules/[^/]+/infrastructure/', '^src/shared/infrastructure/', '^src/app/'] },
    },
    {
      name: 'aplicacion-sin-frameworks',
      comment:
        'application/ no usa BD, Next.js, IA ni logging concretos: los recibe por puertos. Sí puede usar zod (contratos).',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/application/' },
      to: { path: 'node_modules/(pg|drizzle-orm|next|@google/genai|pino|opossum)/' },
    },
    {
      name: 'modulos-solo-por-index',
      comment: 'Un módulo solo puede usar otro módulo a través de su index.ts.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: {
        path: '^src/modules/[^/]+/.+',
        pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'app-solo-por-index',
      comment: 'La UI y los Route Handlers (src/app) solo usan los módulos por su index.ts.',
      severity: 'error',
      from: { path: '^src/app/' },
      to: {
        path: '^src/modules/[^/]+/.+',
        pathNot: '^src/modules/[^/]+/index\\.ts$',
      },
    },
    {
      name: 'ia-solo-en-asistente',
      comment: 'El SDK de Gemini solo se usa en modules/asistente-normativo/infrastructure (ADR-005).',
      severity: 'error',
      from: { pathNot: '^src/modules/asistente-normativo/infrastructure/' },
      to: { path: 'node_modules/@google/genai' },
    },
    {
      name: 'contratos-puros',
      comment:
        'src/contratos solo depende de zod: la interfaz los importa sin arrastrar BD ni servidor (DIS-02).',
      severity: 'error',
      from: { path: '^src/contratos/' },
      to: { pathNot: ['^src/contratos/', 'node_modules/zod/'] },
    },
    {
      name: 'sin-ciclos',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    exclude: { path: '^src/.*\\.d\\.ts$' },
  },
};
