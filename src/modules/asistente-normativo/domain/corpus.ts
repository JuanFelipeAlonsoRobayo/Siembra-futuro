/**
 * Corpus normativo oficial del índice RAG (IMP-06, ADR-005) y su relación con los temas que se
 * pueden explicar. Todas las URL se descargaron y verificaron el 2026-12-05 (HTTP 200 y título de
 * la página o portada del PDF); ninguna se escribió de memoria (skills/revision-humana.md #5).
 */
export interface DocumentoNormativoOficial {
  readonly id: string;
  readonly titulo: string;
  readonly norma: string;
  readonly entidad: string;
  readonly urlOficial: string;
  readonly formato: 'html' | 'pdf';
}

const GESTOR = 'Departamento Administrativo de la Función Pública (Gestor Normativo)';

export const DOCUMENTOS_NORMATIVOS: readonly DocumentoNormativoOficial[] = Object.freeze([
  {
    id: 'decreto-1260-1970',
    titulo: 'Decreto Ley 1260 de 1970 — Estatuto del Registro del Estado Civil de las personas',
    norma: 'Decreto Ley 1260 de 1970',
    entidad: GESTOR,
    urlOficial: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=8256',
    formato: 'html',
  },
  {
    id: 'decreto-64-2020',
    titulo: 'Decreto 64 de 2020 — Afiliación al Sistema General de Seguridad Social en Salud',
    norma: 'Decreto 64 de 2020',
    entidad: GESTOR,
    urlOficial: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=105112',
    formato: 'html',
  },
  {
    id: 'ley-1861-2017',
    titulo: 'Ley 1861 de 2017 — Servicio de reclutamiento, control de reservas y movilización',
    norma: 'Ley 1861 de 2017',
    entidad: GESTOR,
    urlOficial: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=82973',
    formato: 'html',
  },
  {
    id: 'gratuidad-v8',
    titulo:
      'Reglamento Operativo versión 8 — Política de Gratuidad en la Matrícula de las IES públicas (agosto de 2026)',
    norma: 'Reglamento Operativo de Gratuidad v8',
    entidad: 'Ministerio de Educación Nacional',
    urlOficial: 'https://www.mineducacion.gov.co/1780/articles-419531_recurso_8.pdf',
    formato: 'pdf',
  },
]);

/** Tema explicable: código de un TramiteNormativo o la EvaluacionGratuidad. */
export const TEMA_GRATUIDAD = 'GRATUIDAD';

export interface FuenteDeTema {
  readonly documentoId: string;
  /** Artículo que fundamenta la regla del motor (se prefiere en la recuperación). */
  readonly articulo: string;
  /** Términos de búsqueda de texto completo (diccionario `spanish`) si el artículo no aparece. */
  readonly consulta: string;
}

/**
 * Tema → artículo oficial. Los temas ausentes (PAI, Saber 11, cédula) no tienen texto normativo
 * descargable de un dominio oficial: la explicación muestra solo la ReferenciaNormativa (degradada).
 */
export const FUENTES_POR_TEMA: Readonly<Record<string, FuenteDeTema>> = Object.freeze({
  REGISTRO_CIVIL_NACIMIENTO: {
    documentoId: 'decreto-1260-1970',
    articulo: 'Artículo 48',
    consulta: 'inscripción nacimiento mes siguiente',
  },
  AFILIACION_EPS_RECIEN_NACIDO: {
    documentoId: 'decreto-64-2020',
    articulo: 'Artículo 2.1.3.11',
    consulta: 'afiliación recién nacido',
  },
  TARJETA_IDENTIDAD_PRIMERA_VEZ: {
    documentoId: 'decreto-1260-1970',
    articulo: 'Artículo 109',
    consulta: 'tarjetas de identidad siete años',
  },
  TARJETA_IDENTIDAD_RENOVACION: {
    documentoId: 'decreto-1260-1970',
    articulo: 'Artículo 109',
    consulta: 'tarjeta de identidad renovará catorce',
  },
  SITUACION_MILITAR: {
    documentoId: 'ley-1861-2017',
    articulo: 'Artículo 11',
    consulta: 'definir situación militar mayoría de edad',
  },
  [TEMA_GRATUIDAD]: {
    documentoId: 'gratuidad-v8',
    articulo: 'Artículo 11',
    consulta: 'requisitos acceso beneficio gratuidad matrícula',
  },
});
