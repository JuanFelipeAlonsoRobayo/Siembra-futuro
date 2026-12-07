'use client';
/**
 * Aviso de almacenamiento local para quien llega por primera vez (Ley 1581 de 2012): qué se
 * guarda, dónde y cuándo se pierde. No hay cookies que aceptar; "Entendido" solo oculta el aviso.
 */
import { IconoGuia } from './Iconos';
import { aceptarAviso, usePreferencias } from './preferencias';

export function AvisoAlmacenamiento() {
  const preferencias = usePreferencias();
  if (!preferencias || !preferencias.bienvenidaVista || preferencias.avisoAceptado) return null;

  return (
    <section className="aviso-almacenamiento" aria-labelledby="aviso-almacenamiento-titulo">
      <div className="aviso aviso-almacenamiento-cuerpo">
        <span className="bienvenida-icono">
          <IconoGuia tema="PRIVACIDAD" />
        </span>
        <div>
          <h2 id="aviso-almacenamiento-titulo">Sus datos se guardan solo en este navegador</h2>
          <p>
            <strong>No usamos cookies.</strong> Los perfiles de sus hijos se guardan en este
            navegador, no en una base de datos. Si borra los datos del navegador, usa modo incógnito
            o cambia de equipo, se perderán.
          </p>
          <div className="acciones">
            <button type="button" onClick={aceptarAviso}>
              Entendido
            </button>
            <a className="enlace-boton" href="#privacidad">
              Más información
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
