import { err, ok, type Result } from '@/shared/kernel';
import type { ErrorCampoPerfil } from './errores-perfil';

export const SEXOS_REGISTRADOS = ['MASCULINO', 'FEMENINO'] as const;
export type SexoRegistrado = (typeof SEXOS_REGISTRADOS)[number];

export function crearSexoRegistrado(valor: string): Result<SexoRegistrado, ErrorCampoPerfil> {
  return (SEXOS_REGISTRADOS as readonly string[]).includes(valor)
    ? ok(valor as SexoRegistrado)
    : err({
        campo: 'sexoRegistrado',
        codigo: 'SEXO_REGISTRADO_INVALIDO',
        mensaje: 'El sexo registrado debe ser MASCULINO o FEMENINO.',
      });
}
