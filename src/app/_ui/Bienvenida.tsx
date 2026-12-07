'use client';
/**
 * Bienvenida en tres pasos para quien llega por primera vez: qué es la plataforma, cómo se usa
 * y cómo se cuidan sus datos. Solo presentación: no consulta la API ni lee perfiles.
 * Que ya la vio se recuerda en este navegador (preferencias.ts), nunca con cookies.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { IconoGuia, IconoLogo, type TemaGuia } from './Iconos';
import { marcarBienvenidaVista, usePreferencias, volverAVerBienvenida } from './preferencias';

type Paso = { etiqueta: string; titulo: string; contenido: ReactNode };

function Punto({
  tema,
  titulo,
  children,
}: {
  tema: TemaGuia;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <li className="bienvenida-punto">
      <span className="bienvenida-icono">
        <IconoGuia tema={tema} />
      </span>
      <span>
        <strong>{titulo}</strong>
        <span className="nota">{children}</span>
      </span>
    </li>
  );
}

const PASOS: readonly Paso[] = [
  {
    etiqueta: 'Qué es',
    titulo: 'Lo que su hijo necesita, en el momento justo',
    contenido: (
      <>
        <p>
          Siembra Futuro reúne en un solo lugar los <strong>trámites oficiales</strong> que le
          corresponden a su hijo según su edad, los <strong>colegios</strong> de su municipio por
          puntaje Saber 11 y la oferta de <strong>educación superior</strong> con Gratuidad.
        </p>
        <p className="nota">
          Cada regla cita la norma oficial colombiana. Los resultados son orientativos y no
          reemplazan a la entidad responsable.
        </p>
      </>
    ),
  },
  {
    etiqueta: 'Cómo funciona',
    titulo: 'Tres pasos y listo',
    contenido: (
      <ol className="bienvenida-puntos-lista">
        <Punto tema="PERFIL" titulo="1. Agregue a su hijo">
          Un apodo, la fecha de nacimiento, el sexo registrado y el municipio. Nada más.
        </Punto>
        <Punto tema="LINEA" titulo="2. Vea su línea de tiempo">
          Dónde están hoy («Usted está aquí»), qué plazos se vencieron, qué hacer ahora y qué viene
          más adelante. Marque con ✓ lo que ya hicieron.
        </Punto>
        <Punto tema="ESTUDIO" titulo="3. Planee el estudio">
          Colegios por puntaje Saber 11, programas de educación superior y si podría acceder a
          Gratuidad.
        </Punto>
      </ol>
    ),
  },
  {
    etiqueta: 'Sus datos',
    titulo: 'Sus datos se quedan con usted',
    contenido: (
      <ul className="bienvenida-puntos-lista">
        <Punto tema="PRIVACIDAD" titulo="Sin cuenta, sin cookies, sin documentos">
          No pedimos cédula, tarjeta de identidad ni nombres reales. No usamos cookies.
        </Punto>
        <Punto tema="PERFIL" titulo="Guardado solo en este navegador">
          Los perfiles quedan en el almacenamiento local de este navegador; no se guardan en ninguna
          base de datos. Si borra los datos del navegador, usa modo incógnito o cambia de equipo,
          tendrá que agregarlos de nuevo.
        </Punto>
      </ul>
    ),
  },
];

/** Lleva el foco al primer campo del formulario (sin desplazar la página a la fuerza). */
function enfocarFormulario() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('.contenido form input, .contenido form select')?.focus();
  });
}

const ENFOCABLES = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export function Bienvenida() {
  const preferencias = usePreferencias();
  const abierta = preferencias !== null && !preferencias.bienvenidaVista;
  const [indice, setIndice] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const id = useId();

  useEffect(() => {
    if (!abierta) return;
    document.body.classList.add('con-dialogo');
    return () => document.body.classList.remove('con-dialogo');
  }, [abierta]);

  useEffect(() => {
    if (abierta) titulo.current?.focus();
  }, [abierta, indice]);

  const paso = PASOS[indice];
  if (!abierta || !paso) return null;

  const esUltimo = indice === PASOS.length - 1;

  function cerrar() {
    marcarBienvenidaVista();
    setIndice(0);
    enfocarFormulario();
  }

  /** Esc cierra; Tab no sale del diálogo mientras está abierto. */
  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      cerrar();
      return;
    }
    if (e.key !== 'Tab' || !panel.current) return;
    const enfocables = [...panel.current.querySelectorAll<HTMLElement>(ENFOCABLES)];
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (!primero || !ultimo) return;
    if (
      e.shiftKey &&
      (document.activeElement === primero || document.activeElement === titulo.current)
    ) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  }

  return (
    <div className="bienvenida" onKeyDown={alTeclear}>
      <div
        ref={panel}
        className="bienvenida-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        aria-describedby={`${id}-progreso`}
      >
        <div className="bienvenida-cabecera">
          <span className="bienvenida-marca">
            <IconoLogo className="logo" />
            Siembra Futuro
          </span>
          <button type="button" className="secundario" onClick={cerrar}>
            Saltar
          </button>
        </div>

        <div key={indice} className="bienvenida-paso">
          <p className="bienvenida-etiqueta" id={`${id}-progreso`}>
            Paso {indice + 1} de {PASOS.length} · {paso.etiqueta}
          </p>
          <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1}>
            {paso.titulo}
          </h2>
          {paso.contenido}
        </div>

        <div className="bienvenida-pie">
          <ol className="bienvenida-puntos" aria-hidden="true">
            {PASOS.map((p, i) => (
              <li key={p.etiqueta} className={i === indice ? 'activo' : undefined} />
            ))}
          </ol>
          <div className="acciones">
            {indice > 0 && (
              <button type="button" className="secundario" onClick={() => setIndice(indice - 1)}>
                Atrás
              </button>
            )}
            {esUltimo ? (
              <button type="button" onClick={cerrar}>
                Empezar
              </button>
            ) : (
              <button type="button" onClick={() => setIndice(indice + 1)}>
                Siguiente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Botón del encabezado para volver a ver la bienvenida. */
export function BotonComoFunciona() {
  return (
    <button type="button" className="como-funciona" onClick={volverAVerBienvenida}>
      ¿Cómo funciona?
    </button>
  );
}
