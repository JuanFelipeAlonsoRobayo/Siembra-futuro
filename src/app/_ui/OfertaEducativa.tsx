'use client';
import { useCallback, useId, useState } from 'react';
import type { RespuestaLineaDeTiempo, RespuestaProgramas } from '@/contratos/api-v1';
import { api } from './cliente-api';
import { useConsulta } from './use-consulta';

type Bloque = RespuestaLineaDeTiempo['bloques']['colegios'];
type Programa = RespuestaProgramas['items'][number];

const ETIQUETAS: Record<string, string> = {
  OFICIAL: 'Oficial',
  PRIVADO: 'Privado',
  TECNICO: 'Técnico profesional',
  TECNOLOGICO: 'Tecnológico',
  UNIVERSITARIO: 'Universitario',
  PRESENCIAL: 'Presencial',
  VIRTUAL: 'Virtual',
  DISTANCIA: 'A distancia',
};

export function BloqueInactivo({ titulo, bloque }: { titulo: string; bloque: Bloque }) {
  return (
    <section className="tarjeta inactivo" aria-label={titulo}>
      <h2>{titulo}</h2>
      <p>
        <span className="estado">
          {bloque.estado === 'ETAPA_FUTURA' ? 'Etapa futura' : 'Fuera de rango'}
        </span>{' '}
        {bloque.aviso}
      </p>
    </section>
  );
}

function Paginador({
  pagina,
  total,
  tamano,
  onCambiar,
}: {
  pagina: number;
  total: number;
  tamano: number;
  onCambiar: (p: number) => void;
}) {
  const paginas = Math.max(1, Math.ceil(total / tamano));
  return (
    <nav className="paginador" aria-label="Paginación">
      <button
        type="button"
        className="secundario"
        disabled={pagina <= 1}
        onClick={() => onCambiar(pagina - 1)}
      >
        Anterior
      </button>
      <span>
        Página {pagina} de {paginas} ({total} resultados)
      </span>
      <button
        type="button"
        className="secundario"
        disabled={pagina >= paginas}
        onClick={() => onCambiar(pagina + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}

/** Colegios del municipio por puntaje Saber 11 (RF-03), con fuente y fecha de corte visibles. */
export function Colegios({ codigoDane }: { codigoDane: string }) {
  const [pagina, setPagina] = useState(1);
  const cargar = useCallback(() => api.colegios(codigoDane, pagina), [codigoDane, pagina]);
  const { datos, error, cargando } = useConsulta(`${codigoDane}|${pagina}`, cargar);

  return (
    <section className="tarjeta" aria-labelledby="titulo-colegios" aria-busy={cargando}>
      <h2 id="titulo-colegios">Colegios del municipio por puntaje Saber 11</h2>
      {error && <p className="error">{error}</p>}
      {cargando && !datos && <p>Cargando colegios…</p>}
      {datos && (
        <>
          {datos.aviso && <p className="aviso">{datos.aviso}</p>}
          {datos.fuente && (
            <p className="nota">
              Fuente: {datos.fuente.nombre} ({datos.fuente.datasetId}), periodo{' '}
              {datos.fuente.periodoIcfes}, fecha de corte {datos.fechaCorteDatos}. Puntaje global
              promedio de los estudiantes evaluados en cada sede.
            </p>
          )}
          {datos.items.length > 0 && (
            <div className="tabla-contenedor">
              <table>
                <caption className="solo-lectores">
                  Colegios ordenados de mayor a menor puntaje
                </caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Establecimiento (sede)</th>
                    <th scope="col">Sector</th>
                    <th scope="col">Puntaje global</th>
                    <th scope="col">Evaluados</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.items.map((c, i) => (
                    <tr key={c.codigoDaneSede}>
                      <td data-etiqueta="#">
                        {(datos.paginacion.pagina - 1) * datos.paginacion.tamanoPagina + i + 1}
                      </td>
                      <td data-etiqueta="Establecimiento">{c.nombre}</td>
                      <td data-etiqueta="Sector">{ETIQUETAS[c.sector]}</td>
                      <td className="numero" data-etiqueta="Puntaje global">
                        {c.puntajeGlobal.toFixed(2)}
                      </td>
                      <td className="numero" data-etiqueta="Evaluados">
                        {c.numeroEvaluados ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {datos.paginacion.total > datos.paginacion.tamanoPagina && (
            <Paginador
              pagina={datos.paginacion.pagina}
              total={datos.paginacion.total}
              tamano={datos.paginacion.tamanoPagina}
              onCambiar={setPagina}
            />
          )}
        </>
      )}
    </section>
  );
}

function TablaProgramas({ programas, titulo }: { programas: readonly Programa[]; titulo: string }) {
  return (
    <div className="tabla-contenedor">
      <table>
        <caption className="solo-lectores">{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Programa</th>
            <th scope="col">Institución</th>
            <th scope="col">Nivel</th>
            <th scope="col">Modalidad</th>
            <th scope="col">Sector</th>
            <th scope="col">SNIES</th>
          </tr>
        </thead>
        <tbody>
          {programas.map((p) => (
            <tr key={p.codigoSnies}>
              <td data-etiqueta="Programa">{p.nombrePrograma}</td>
              <td data-etiqueta="Institución">{p.institucion}</td>
              <td data-etiqueta="Nivel">{ETIQUETAS[p.nivelFormacion]}</td>
              <td data-etiqueta="Modalidad">{ETIQUETAS[p.modalidad]}</td>
              <td data-etiqueta="Sector">{ETIQUETAS[p.sector]}</td>
              <td data-etiqueta="SNIES">{p.codigoSnies}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FILTROS = [
  { clave: 'sector', etiqueta: 'Sector', opciones: ['OFICIAL', 'PRIVADO'] },
  {
    clave: 'nivelFormacion',
    etiqueta: 'Nivel',
    opciones: ['TECNICO', 'TECNOLOGICO', 'UNIVERSITARIO'],
  },
  { clave: 'modalidad', etiqueta: 'Modalidad', opciones: ['PRESENCIAL', 'VIRTUAL', 'DISTANCIA'] },
] as const;

type Filtros = { sector?: string; nivelFormacion?: string; modalidad?: string };

/** Programas de educación superior del municipio con filtros y oferta destacada (RF-04). */
export function Programas({ codigoDane }: { codigoDane: string }) {
  const id = useId();
  const [filtros, setFiltros] = useState<Filtros>({});
  const [pagina, setPagina] = useState(1);
  const cargar = useCallback(
    () => api.programas(codigoDane, filtros, pagina),
    [codigoDane, filtros, pagina],
  );
  const { datos, error, cargando } = useConsulta(
    `${codigoDane}|${JSON.stringify(filtros)}|${pagina}`,
    cargar,
  );

  return (
    <section className="tarjeta" aria-labelledby="titulo-programas" aria-busy={cargando}>
      <h2 id="titulo-programas">Educación superior en el municipio</h2>
      <div className="filtros">
        {FILTROS.map((f) => (
          <div key={f.clave}>
            <label htmlFor={`${id}-${f.clave}`}>{f.etiqueta}</label>
            <select
              id={`${id}-${f.clave}`}
              value={filtros[f.clave] ?? ''}
              onChange={(e) => {
                setFiltros({ ...filtros, [f.clave]: e.target.value || undefined });
                setPagina(1);
              }}
            >
              <option value="">Todos</option>
              {f.opciones.map((o) => (
                <option key={o} value={o}>
                  {ETIQUETAS[o]}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {cargando && !datos && <p>Cargando programas…</p>}
      {datos && (
        <>
          {datos.aviso && <p className="aviso">{datos.aviso}</p>}
          {datos.fuente && (
            <p className="nota">
              Fuente: {datos.fuente.nombre} ({datos.fuente.datasetId}), programas de pregrado con
              matrícula reportada; fecha de corte {datos.fechaCorteDatos}.
            </p>
          )}
          {datos.destacados && (
            <div className="destacados" role="note">
              <h3>Opciones destacadas</h3>
              <p>{datos.destacados.motivo}</p>
              <details>
                <summary>
                  Técnicos y tecnológicos en el municipio (
                  {datos.destacados.tecnicosYTecnologicos.length})
                </summary>
                <TablaProgramas
                  programas={datos.destacados.tecnicosYTecnologicos}
                  titulo="Programas técnicos y tecnológicos"
                />
              </details>
              <details>
                <summary>
                  Virtuales y a distancia ({datos.destacados.virtualesYDistancia.length})
                </summary>
                <TablaProgramas
                  programas={datos.destacados.virtualesYDistancia}
                  titulo="Programas virtuales y a distancia"
                />
              </details>
            </div>
          )}
          {datos.items.length > 0 && (
            <TablaProgramas programas={datos.items} titulo="Programas que cumplen los filtros" />
          )}
          {datos.items.length === 0 && !datos.aviso && <p>No hay programas con esos filtros.</p>}
          {datos.paginacion.total > datos.paginacion.tamanoPagina && (
            <Paginador
              pagina={datos.paginacion.pagina}
              total={datos.paginacion.total}
              tamano={datos.paginacion.tamanoPagina}
              onCambiar={setPagina}
            />
          )}
        </>
      )}
    </section>
  );
}
