'use client';
import { useEffect, useState } from 'react';
import { mensajeDeError } from './cliente-api';

interface Estado<T> {
  readonly clave: string;
  readonly datos?: T;
  readonly error?: string;
}

/**
 * Carga datos cuando cambia `clave` (null = no cargar). El estado "cargando" se deriva de la clave,
 * así una respuesta vieja nunca reemplaza a la de la consulta actual.
 */
export function useConsulta<T>(clave: string | null, cargar: () => Promise<T>) {
  const [estado, setEstado] = useState<Estado<T> | null>(null);
  useEffect(() => {
    if (clave === null) return;
    let vigente = true;
    cargar().then(
      (datos) => vigente && setEstado({ clave, datos }),
      (error: unknown) => vigente && setEstado({ clave, error: mensajeDeError(error) }),
    );
    return () => {
      vigente = false;
    };
  }, [clave, cargar]);
  const actual = estado?.clave === clave ? estado : null;
  return {
    datos: actual?.datos,
    error: actual?.error,
    cargando: clave !== null && actual === null,
  };
}
