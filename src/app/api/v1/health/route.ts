import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Vivacidad del proceso (ADR-006): no consulta dependencias. */
export const GET = manejadorApi('salud', async () =>
  Response.json({ estado: 'ok', servicio: 'siembra-futuro' }),
);
