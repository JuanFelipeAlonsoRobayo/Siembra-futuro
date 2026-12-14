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

const parametroCodigoDane = {
  name: 'codigoDane',
  in: 'path',
  required: true,
  description: 'Código DIVIPOLA de 4 o 5 dígitos',
  schema: { type: 'string', pattern: '^\\d{4,5}$' },
};
/** Un parámetro de consulta por cada campo de un esquema zod de objeto. */
const parametrosDeConsulta = (esquema: z.ZodObject) =>
  Object.entries(esquema.shape).map(([name, campo]) => ({
    name,
    in: 'query',
    required: false,
    schema: enLinea(campo as z.ZodType),
  }));

const { schemas } = z.toJSONSchema(z.globalRegistry, {
  target: 'draft-2020-12',
  uri: (id) => `#/components/schemas/${id}`,
}) as { schemas: Record<string, Record<string, unknown>> };
for (const s of Object.values(schemas)) delete s.$schema;

const documento = {
  openapi: '3.1.0',
  info: {
    title: 'Siembra Futuro API',
    version: '1.0.0',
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
          '415': problema('Content-Type distinto de application/json (ENTRADA_INVALIDA)'),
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
    '/municipios/{codigoDane}/colegios': {
      get: {
        summary:
          'Colegios del municipio ordenados por puntaje global Saber 11, con fuente y fecha de corte (RF-03)',
        parameters: [parametroCodigoDane, ...parametrosDeConsulta(c.ConsultaPaginada)],
        responses: {
          '200': {
            description:
              'Página de colegios (lista vacía con aviso si el municipio no tiene datos)',
            content: json(ref('RespuestaColegios')),
          },
          '400': problema('Código DANE o paginación inválidos'),
          '404': problema('Municipio inexistente (MUNICIPIO_INEXISTENTE)'),
        },
      },
    },
    '/municipios/{codigoDane}/programas': {
      get: {
        summary:
          'Programas de educación superior del municipio con filtros y oferta destacada (RF-04)',
        parameters: [parametroCodigoDane, ...parametrosDeConsulta(c.ConsultaProgramas)],
        responses: {
          '200': {
            description: 'Página de programas, filtros aplicados y destacados',
            content: json(ref('RespuestaProgramas')),
          },
          '400': problema('Código DANE, filtro o paginación inválidos'),
          '404': problema('Municipio inexistente (MUNICIPIO_INEXISTENTE)'),
        },
      },
    },
    '/gratuidad/evaluaciones': {
      post: {
        summary:
          'Evalúa la elegibilidad a la Política de Gratuidad (Reglamento Operativo v8, Art. 11) (RF-05)',
        requestBody: { required: true, content: json(ref('SolicitudEvaluacionGratuidad')) },
        responses: {
          '200': {
            description: 'Evaluación determinista orientativa',
            content: json(ref('RespuestaEvaluacionGratuidad')),
          },
          '400': problema('Entrada inválida o campos no permitidos (PII_PROHIBIDA)'),
          '415': problema('Content-Type distinto de application/json (ENTRADA_INVALIDA)'),
        },
      },
    },
    '/explicaciones': {
      post: {
        summary:
          'Explicación normativa con cita literal; nunca modifica el estado del motor (RF-06)',
        requestBody: { required: true, content: json(ref('SolicitudExplicacion')) },
        responses: {
          '200': {
            description:
              'Explicación (degradado: true si solo hay referencia oficial o cita sin resumen)',
            content: json(ref('RespuestaExplicacion')),
          },
          '400': problema(
            'TEMA_DESCONOCIDO, ESTADO_NO_CORRESPONDE, PII_PROHIBIDA o entrada inválida',
          ),
          '415': problema('Content-Type distinto de application/json (ENTRADA_INVALIDA)'),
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
