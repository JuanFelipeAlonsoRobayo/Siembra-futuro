'use client';
/**
 * Perfiles de hijos guardados SOLO en el navegador (localStorage), sin cuenta ni servidor
 * (RF-01, Ley 1581 de 2012). El alias nunca se envía a la API.
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { FechaIso, Municipio, SexoRegistrado } from '@/contratos/api-v1';
import { borrarTodosLosHechos, eliminarHechos } from './hechos';

export const PerfilHijo = z.object({
  id: z.string(),
  alias: z.string().min(1).max(30),
  fechaNacimiento: FechaIso,
  sexoRegistrado: SexoRegistrado,
  municipio: Municipio,
});
export type PerfilHijo = z.infer<typeof PerfilHijo>;

const CLAVE = 'siembra-futuro:perfiles:v1';
const VACIO: readonly PerfilHijo[] = Object.freeze([]);
const oyentes = new Set<() => void>();
let cache: readonly PerfilHijo[] | null = null;

function leer(): readonly PerfilHijo[] {
  if (cache) return cache;
  try {
    const guardado = z.array(PerfilHijo).safeParse(JSON.parse(localStorage.getItem(CLAVE) ?? '[]'));
    cache = guardado.success ? guardado.data : VACIO;
  } catch {
    cache = VACIO; // almacenamiento corrupto o bloqueado: se empieza de cero
  }
  return cache;
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      cache = null;
      oyente();
    }
  };
  window.addEventListener('storage', alCambiarOtraPestana);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener('storage', alCambiarOtraPestana);
  };
}

function guardar(perfiles: readonly PerfilHijo[]) {
  cache = perfiles;
  localStorage.setItem(CLAVE, JSON.stringify(perfiles));
  for (const oyente of oyentes) oyente();
}

export function usePerfiles(): readonly PerfilHijo[] {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export function guardarPerfil(perfil: PerfilHijo) {
  const actuales = leer();
  const existe = actuales.some((p) => p.id === perfil.id);
  guardar(existe ? actuales.map((p) => (p.id === perfil.id ? perfil : p)) : [...actuales, perfil]);
}

export function eliminarPerfil(id: string) {
  guardar(leer().filter((p) => p.id !== id));
  eliminarHechos(id); // las marcas "Ya lo hicimos" se borran con el perfil (Ley 1581)
}

/** "Borrar todos mis datos": quita todos los perfiles y sus marcas de este navegador. */
export function borrarTodosLosPerfiles() {
  cache = VACIO;
  localStorage.removeItem(CLAVE);
  for (const oyente of oyentes) oyente();
  borrarTodosLosHechos();
}
