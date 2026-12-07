'use client';
/**
 * Preferencias de presentación guardadas SOLO en este navegador (localStorage): si ya vio la
 * bienvenida y si aceptó el aviso de almacenamiento. No contienen datos de los hijos, no usan
 * cookies y nunca viajan a la API.
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

const Preferencias = z.object({
  bienvenidaVista: z.boolean(),
  avisoAceptado: z.boolean(),
});
export type Preferencias = z.infer<typeof Preferencias>;

const CLAVE = 'siembra-futuro:preferencias:v1';
const INICIALES: Readonly<Preferencias> = Object.freeze({
  bienvenidaVista: false,
  avisoAceptado: false,
});
const oyentes = new Set<() => void>();
let cache: Readonly<Preferencias> | null = null;

function leer(): Readonly<Preferencias> {
  if (cache) return cache;
  try {
    const guardado = Preferencias.safeParse(JSON.parse(localStorage.getItem(CLAVE) ?? 'null'));
    cache = guardado.success ? guardado.data : INICIALES;
  } catch {
    cache = INICIALES; // almacenamiento corrupto o bloqueado: se empieza de cero
  }
  return cache;
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) {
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

function avisar() {
  for (const oyente of oyentes) oyente();
}

function guardar(cambios: Partial<Preferencias>) {
  cache = { ...leer(), ...cambios };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(cache));
  } catch {
    // almacenamiento bloqueado: la preferencia vale solo mientras la pestaña esté abierta
  }
  avisar();
}

/** `null` mientras no se ha leído el navegador (render del servidor e hidratación). */
export function usePreferencias(): Readonly<Preferencias> | null {
  return useSyncExternalStore(suscribir, leer, () => null);
}

export function marcarBienvenidaVista() {
  guardar({ bienvenidaVista: true });
}

export function volverAVerBienvenida() {
  guardar({ bienvenidaVista: false });
}

export function aceptarAviso() {
  guardar({ avisoAceptado: true });
}

export function borrarPreferencias() {
  cache = INICIALES;
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // almacenamiento bloqueado: no había nada guardado
  }
  avisar();
}
