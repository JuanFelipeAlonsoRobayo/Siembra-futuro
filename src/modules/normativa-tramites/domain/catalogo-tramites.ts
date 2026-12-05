import type { ReglaTramite } from './tipos';

/**
 * Catálogo versionado de los 8 TramiteNormativo del MVP (docs/specs/sdd.md, RF-02).
 * Fuente de verdad del motor determinista: NO agregar, quitar ni modificar reglas sin pasar
 * por las skills `ddd-to-bdd-impact` y `spec-rtm-auditor` (AGENTS.md).
 *
 * Las URL se verificaron el 2026-12-05 (ver /skills/revision-humana.md, hallazgo #5).
 * Ninguna URL se escribió de memoria.
 */
export const VERSION_CATALOGO_TRAMITES = '2026-12-05.v1';

const VERIFICADO = '2026-12-05';

export const CATALOGO_TRAMITES: readonly ReglaTramite[] = Object.freeze([
  {
    codigo: 'REGISTRO_CIVIL_NACIMIENTO',
    orden: 1,
    nombre: 'Registro civil de nacimiento',
    entidad: 'Registraduría Nacional del Estado Civil',
    rangoEdad: { minValor: 0, maxValor: 30, unidad: 'DIAS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Registraduría Nacional del Estado Civil',
      norma: 'Registro de nacimiento (inscripción dentro del mes siguiente al nacimiento)',
      urlOficial: 'https://www.registraduria.gov.co/Registro-de-nacimiento.html',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'INDICE_BUSCADOR',
    },
  },
  {
    codigo: 'AFILIACION_EPS_RECIEN_NACIDO',
    orden: 2,
    nombre: 'Afiliación del recién nacido a la EPS',
    entidad: 'Ministerio de Salud y Protección Social',
    rangoEdad: { minValor: 0, maxValor: 0, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Departamento Administrativo de la Función Pública (Gestor Normativo)',
      norma: 'Decreto 64 de 2020',
      urlOficial: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=105112',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'HTTP_200',
    },
  },
  {
    codigo: 'ESQUEMA_VACUNACION_PAI',
    orden: 3,
    nombre: 'Esquema de vacunación PAI',
    entidad: 'Ministerio de Salud y Protección Social',
    rangoEdad: { minValor: 0, maxValor: 5, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Ministerio de Salud y Protección Social',
      norma: 'Programa Ampliado de Inmunizaciones (PAI) — lineamientos técnicos',
      urlOficial: 'https://vacunacion.minsalud.gov.co/RT/Paginas/lineamientos-tecnicos.aspx',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'HTTP_200',
    },
  },
  {
    codigo: 'TARJETA_IDENTIDAD_PRIMERA_VEZ',
    orden: 4,
    nombre: 'Tarjeta de identidad: primera vez (7 años)',
    entidad: 'Registraduría Nacional del Estado Civil',
    rangoEdad: { minValor: 7, maxValor: 7, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Registraduría Nacional del Estado Civil',
      norma: 'Tarjeta de identidad — primera vez',
      urlOficial: 'https://www.registraduria.gov.co/Tarjeta-de-identidad-Primera-vez-7595.html',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'INDICE_BUSCADOR',
    },
  },
  {
    codigo: 'TARJETA_IDENTIDAD_RENOVACION',
    orden: 5,
    nombre: 'Tarjeta de identidad: renovación (14 años)',
    entidad: 'Registraduría Nacional del Estado Civil',
    rangoEdad: { minValor: 14, maxValor: 14, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Registraduría Nacional del Estado Civil',
      norma:
        'Decreto Ley 1260 de 1970, art. 109 (renovación de la tarjeta de identidad a los 14 años)',
      urlOficial: 'https://wsr.registraduria.gov.co/Estas-son-las-respuestas-a-las-20,6571.html',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'INDICE_BUSCADOR',
    },
  },
  {
    codigo: 'INSCRIPCION_SABER_11',
    orden: 6,
    nombre: 'Inscripción a la prueba Saber 11',
    entidad: 'ICFES',
    rangoEdad: { minValor: 16, maxValor: 17, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Instituto Colombiano para la Evaluación de la Educación (ICFES)',
      norma: 'Examen de Estado Saber 11°',
      urlOficial: 'https://www.icfes.gov.co/evaluaciones-icfes/saber-11/',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'HTTP_200',
    },
  },
  {
    codigo: 'CEDULA_PRIMERA_VEZ',
    orden: 7,
    nombre: 'Cédula por primera vez e inscripción para votar',
    entidad: 'Registraduría Nacional del Estado Civil',
    rangoEdad: { minValor: 18, maxValor: 18, unidad: 'ANIOS' },
    aplicaASexo: 'AMBOS',
    referenciaNormativa: {
      entidad: 'Registraduría Nacional del Estado Civil',
      norma: 'Cédula de ciudadanía — primera vez',
      urlOficial:
        'https://www.registraduria.gov.co/Cedula-amarilla-con-hologramas-Primera-vez-7587.html',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'INDICE_BUSCADOR',
    },
  },
  {
    codigo: 'SITUACION_MILITAR',
    orden: 8,
    nombre: 'Definición de la situación militar',
    entidad: 'Ejército Nacional — Dirección de Reclutamiento',
    rangoEdad: { minValor: 18, maxValor: 18, unidad: 'ANIOS' },
    aplicaASexo: 'MASCULINO',
    referenciaNormativa: {
      entidad: 'Departamento Administrativo de la Función Pública (Gestor Normativo)',
      norma: 'Ley 1861 de 2017',
      urlOficial: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=82973',
      fechaVerificacion: VERIFICADO,
      metodoVerificacion: 'HTTP_200',
    },
  },
] satisfies ReglaTramite[]);
