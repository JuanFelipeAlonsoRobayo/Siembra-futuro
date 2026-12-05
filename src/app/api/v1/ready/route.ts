import { obtenerPool } from '@/shared/infrastructure/db';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';
import { verificarPreparacion } from '@/shared/infrastructure/preparacion';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Preparación (ADR-006): BD accesible y extensión pgvector instalada. */
export const GET = manejadorApi('salud', async () => {
  const preparacion = await verificarPreparacion(obtenerPool());
  return Response.json(
    { estado: preparacion.listo ? 'listo' : 'no_listo', chequeos: preparacion.chequeos },
    { status: preparacion.listo ? 200 : 503 },
  );
});
