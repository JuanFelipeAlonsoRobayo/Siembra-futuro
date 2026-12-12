'use client';
import { useState } from 'react';
import type { RespuestaLineaDeTiempo, SolicitudLineaDeTiempo } from '@/contratos/api-v1';
import {
  estadoVisual,
  ETIQUETAS,
  ordenar,
  vaAntesDelMarcador,
  type EstadoVisual,
  type ItemTramite,
} from './estado-visual';
import { Explicar } from './Explicacion';
import { marcarHecho, useHechos } from './hechos';
import { IconoAqui, IconoEstado } from './Iconos';

type Tramites = RespuestaLineaDeTiempo['tramites'];
type Paso = { item: ItemTramite; visual: EstadoVisual };

/** Rango de edad legible (solo formato del dato que entrega el motor). */
function rango({ minValor, maxValor, unidad }: ItemTramite['rangoEdad']): string {
  const u = unidad === 'DIAS' ? 'días' : 'años';
  if (unidad === 'ANIOS' && maxValor === 0) return 'antes de cumplir 1 año';
  return minValor === maxValor ? `a los ${minValor} ${u}` : `de ${minValor} a ${maxValor} ${u}`;
}

const ancla = (visual: EstadoVisual) => `primer-${visual.toLowerCase()}`;

const CONTADORES: { visual: EstadoVisual; texto: string }[] = [
  { visual: 'VENCIDO', texto: 'Vencidos' },
  { visual: 'AHORA', texto: 'Hágalo ahora' },
  { visual: 'HECHO', texto: 'Hechos' },
];

function ResumenEstados({ pasos }: { pasos: readonly Paso[] }) {
  return (
    <ul className="resumen-estados" aria-label="Resumen de trámites">
      {CONTADORES.map(({ visual, texto }) => {
        const cantidad = pasos.filter((p) => p.visual === visual).length;
        const clase = `contador-estado contador-${visual.toLowerCase()}${cantidad === 0 ? ' cero' : ''}`;
        const contenido = (
          <>
            <IconoEstado estado={visual} />
            <span className="cifra">{cantidad}</span>
            <span className="etiqueta">{texto}</span>
          </>
        );
        return (
          <li key={visual}>
            {cantidad > 0 ? (
              <a className={clase} href={`#${ancla(visual)}`}>
                {contenido}
              </a>
            ) : (
              <span className={clase}>{contenido}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function MarcadorAqui({ edad }: { edad: string }) {
  return (
    <li id="hoy" className="paso paso-aqui" aria-current="step">
      <span className="nodo">
        <IconoAqui />
      </span>
      <div className="aqui">
        <strong>Usted está aquí</strong>
        <span className="edad">{edad}</span>
      </div>
    </li>
  );
}

function NodoTramite({
  paso,
  despues,
  id,
  hecho,
  perfil,
  onMarcar,
}: {
  paso: Paso;
  despues: boolean;
  id?: string;
  hecho: boolean;
  perfil: SolicitudLineaDeTiempo;
  onMarcar: (hecho: boolean) => void;
}) {
  const { item, visual } = paso;
  const idCasilla = `hecho-${item.codigo}`;
  return (
    <li id={id} className={`paso paso-${visual.toLowerCase()}${despues ? ' despues' : ''}`}>
      <span className="nodo">
        <IconoEstado estado={visual} />
      </span>
      <article className="tarjeta-tramite">
        <span className={`estado estado-${visual.toLowerCase()}`}>
          <IconoEstado estado={visual} />
          {ETIQUETAS[visual]}
        </span>
        <h3>{item.nombre}</h3>
        {visual === 'HECHO' && item.estado === 'VENCIDO' && (
          <p className="plazo-oficial">Plazo oficial: vencido</p>
        )}
        <p className="nota meta">
          {item.entidad} · {rango(item.rangoEdad)} ·{' '}
          <a href={item.referenciaNormativa.urlOficial} target="_blank" rel="noreferrer">
            Ver norma<span className="solo-lectores"> {item.referenciaNormativa.norma}</span>
          </a>
        </p>
        <div className="acciones-tramite">
          {item.estado !== 'FUTURO' && (
            <label className="marca-hecho" htmlFor={idCasilla}>
              <input
                id={idCasilla}
                type="checkbox"
                checked={hecho}
                onChange={(e) => onMarcar(e.target.checked)}
              />
              Ya lo hicimos
            </label>
          )}
          <Explicar
            tema={item.codigo}
            estado={item.estado}
            contexto={{ tipo: 'TRAMITE', perfil }}
            nombre={item.nombre}
          />
        </div>
      </article>
    </li>
  );
}

/**
 * Línea de tiempo de trámites (RF-02): "Usted está aquí", vencidos resaltados, hechos con chulo
 * y lo que viene más adelante. El estado lo asigna el motor; la UI solo lo presenta.
 */
export function LineaDeTiempo({
  tramites,
  perfil,
  perfilId,
  alias,
  edad,
}: {
  tramites: Tramites;
  perfil: SolicitudLineaDeTiempo;
  perfilId: string;
  alias: string;
  edad: string;
}) {
  const hechos = useHechos(perfilId);
  const [anuncio, setAnuncio] = useState('');

  const pasos = ordenar(
    tramites.items.map((item) => ({
      item,
      visual: estadoVisual(item, hechos.includes(item.codigo)),
    })),
  );
  const antes = pasos.filter((p) => vaAntesDelMarcador(p.visual));
  const despues = pasos.filter((p) => !vaAntesDelMarcador(p.visual));
  const primeros = new Set<EstadoVisual>();
  const idDe = (visual: EstadoVisual) => {
    if (primeros.has(visual)) return undefined;
    primeros.add(visual);
    return ancla(visual);
  };

  function marcar(item: ItemTramite, hecho: boolean) {
    marcarHecho(perfilId, item.codigo, hecho);
    setAnuncio(`${item.nombre} ${hecho ? 'marcado como hecho' : 'marcado como pendiente'}.`);
  }

  const nodo = (paso: Paso, esDespues: boolean) => (
    <NodoTramite
      key={paso.item.codigo}
      paso={paso}
      despues={esDespues}
      id={idDe(paso.visual)}
      hecho={hechos.includes(paso.item.codigo)}
      perfil={perfil}
      onMarcar={(hecho) => marcar(paso.item, hecho)}
    />
  );

  return (
    <section className="tarjeta" aria-labelledby="titulo-tramites">
      <div className="linea-cabecera">
        <h2 id="titulo-tramites">Línea de tiempo de trámites</h2>
        <span className="nota">Catálogo {tramites.versionCatalogo}</span>
      </div>
      <p className="nota">
        Calculada con reglas fijas a partir de la edad y el sexo registrado. Las marcas &quot;Ya lo
        hicimos&quot; se guardan solo en este navegador.
      </p>
      <ResumenEstados pasos={pasos} />
      <ol className="linea" aria-label={`Línea de tiempo de trámites de ${alias}`}>
        {antes.map((p) => nodo(p, false))}
        <MarcadorAqui edad={edad} />
        {despues.map((p) => nodo(p, true))}
      </ol>
      <p className="solo-lectores" aria-live="polite">
        {anuncio}
      </p>
      <a className="ir-a-hoy" href="#hoy">
        <IconoAqui />
        Ir a hoy
      </a>
    </section>
  );
}

/** Esqueleto de carga con la forma del riel (sin spinner a pantalla completa). */
export function LineaDeTiempoCargando() {
  return (
    <section className="tarjeta" aria-busy="true" aria-label="Calculando la línea de tiempo">
      <h2>Línea de tiempo de trámites</h2>
      <p className="nota">Calculando la línea de tiempo…</p>
      <ol className="linea esqueleto" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="paso">
            <span className="nodo" />
            <div className="barra" />
          </li>
        ))}
      </ol>
    </section>
  );
}
