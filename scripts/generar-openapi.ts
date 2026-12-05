/**
 * Genera docs/api/openapi.yaml a partir de los contratos zod (DIS-02). No se escribe a mano.
 *   npm run openapi:gen     → escribe el archivo
 *   npm run openapi:check   → falla si el archivo no coincide con los contratos (lo usa api-contract-sync)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
import { z } from 'zod';
import * as c from '@/contratos/api-v1';

const RUTA = 'docs/api/openapi.yaml';
const ref = (id: string) => ({ $ref: `#/components/schemas/${id}` });
const json = (schema: object) => ({ 'application/json': { schema } });
const problema = (descripcion: string) => ({
  description: descripcion,
  content: { 'application/problem+json': { schema: ref('Problema') } },
});
const enLinea = (schema: z.ZodType) => {
  const resto: Record<string, unknown> = z.toJSONSchema(schema, { target: 'draft-2020-12' });
  delete resto.$schema;
  return resto;
};

const { schemas } = z.toJSONSchema(z.globalRegistry, {
  target: 'draft-2020-12',
  uri: (id) => `#/components/schemas/${id}`,
}) as { schemas: Record<string, Record<string, unknown>> };
for (const s of Object.values(schemas)) delete s.$schema;

const documento = {
  openapi: '3.1.0',
  info: {
    title: 'Siembra Futuro API',
    version: '0.2.0',
    description:
      'API stateless y sin autenticación. No acepta alias, nombres ni documentos de identidad (Ley 1581 de 2012). Toda respuesta incluye la cabecera x-request-id.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/linea-de-tiempo': {
      post: {
        summary:
          'Calcula la línea de tiempo de trámites y bloques educativos de un hijo (RF-01, RF-02)',
        requestBody: { required: true, content: json(ref('SolicitudLineaDeTiempo')) },
        responses: {
          '200': {
            description: 'Línea de tiempo determinista',
            content: json(ref('RespuestaLineaDeTiempo')),
          },
          '400': problema(
            'Perfil inválido (PERFIL_INVALIDO), campos no permitidos (PII_PROHIBIDA) o entrada inválida',
          ),
          '503': problema('Base de datos no disponible'),
        },
      },
    },
    '/municipios': {
      get: {
        summary: 'Busca municipios DIVIPOLA por nombre o código (RF-01)',
        parameters: [
          { name: 'q', in: 'query', required: true, schema: enLinea(c.ConsultaMunicipios.shape.q) },
        ],
        responses: {
          '200': {
            description: 'Municipios encontrados (máx. 20)',
            content: json(ref('RespuestaMunicipios')),
          },
          '400': problema('Consulta inválida'),
        },
      },
    },
    '/health': {
      get: {
        summary: 'Vivacidad del proceso',
        responses: {
          '200': { description: 'Proceso vivo', content: json(enLinea(c.RespuestaSalud)) },
        },
      },
    },
    '/ready': {
      get: {
        summary: 'Preparación: base de datos y pgvector',
        responses: {
          '200': { description: 'Listo', content: json(enLinea(c.RespuestaPreparacion)) },
          '503': { description: 'No listo', content: json(enLinea(c.RespuestaPreparacion)) },
        },
      },
    },
  },
  components: { schemas },
};

const yaml =
  '# Generado por scripts/generar-openapi.ts a partir de src/contratos/api-v1.ts. No editar a mano.\n' +
  stringify(documento, { lineWidth: 0 });

if (process.argv.includes('--check')) {
  const actual = existsSync(RUTA) ? readFileSync(RUTA, 'utf8').replace(/\r\n/g, '\n') : '';
  if (actual !== yaml) {
    console.error(`${RUTA} no coincide con los contratos. Ejecute: npm run openapi:gen`);
    process.exit(1);
  }
  console.warn(`${RUTA} está sincronizado con los contratos.`);
} else {
  writeFileSync(RUTA, yaml, 'utf8');
  console.warn(
    `Escrito ${RUTA} (${Object.keys(documento.paths).length} rutas, ${Object.keys(schemas).length} esquemas).`,
  );
}
