'use client';
/**
 * Marcas "Ya lo hicimos" de los padres (skill frontend-design-system, regla 3).
 * NO es un estado normativo: el motor sigue decidiendo VENCIDO | ACTUAL | FUTURO.
 * Se guardan SOLO en este navegador (localStorage), por id local del perfil → códigos de
 * trámite. Nunca viajan a la API ni a Gemini, no guardan fechas ni documentos y se borran
 * al eliminar el perfil (Ley 1581 de 2012).
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

const Hechos = z.record(z.string(), z.array(z.string().max(60)).max(50));
type Hechos = z.infer<typeof Hechos>;

const CLAVE = 'siembra-futuro:hechos:v1';
const VACIO: Readonly<Hechos> = Object.freeze({});
const SIN_HECHOS: readonly string[] = Object.freeze([]);
const oyentes = new Set<() => void>();
let cache: Readonly<Hechos> | null = null;

function leer(): Readonly<Hechos> {
  if (cache) return cache;
  try {
    const guardado = Hechos.safeParse(JSON.parse(localStorage.getItem(CLAVE) ?? '{}'));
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

function guardar(hechos: Readonly<Hechos>) {
  cache = hechos;
  localStorage.setItem(CLAVE, JSON.stringify(hechos));
  for (const oyente of oyentes) oyente();
}

/** Códigos de trámite que los padres marcaron como hechos para un perfil. */
export function useHechos(perfilId: string): readonly string[] {
  return useSyncExternalStore(
    suscribir,
    () => leer()[perfilId] ?? SIN_HECHOS,
    () => SIN_HECHOS,
  );
}

export function marcarHecho(perfilId: string, codigo: string, hecho: boolean) {
  const actuales = leer();
  const delPerfil = (actuales[perfilId] ?? []).filter((c) => c !== codigo);
  guardar({ ...actuales, [perfilId]: hecho ? [...delPerfil, codigo] : delPerfil });
}

export function eliminarHechos(perfilId: string) {
  const { [perfilId]: _eliminado, ...resto } = leer();
  guardar(resto);
}

/** "Borrar todos mis datos": quita la clave del navegador, no solo la vacía. */
export function borrarTodosLosHechos() {
  cache = VACIO;
  localStorage.removeItem(CLAVE);
  for (const oyente of oyentes) oyente();
}
