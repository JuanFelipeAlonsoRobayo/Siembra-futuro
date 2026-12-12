'use client';
import { useCallback, useState } from 'react';
import { api, ErrorApi, mensajeDeError } from './cliente-api';
import { FormularioPerfil } from './FormularioPerfil';
import { Gratuidad } from './Gratuidad';
import { LineaDeTiempo, LineaDeTiempoCargando } from './LineaDeTiempo';
import { BloqueInactivo, Colegios, Programas } from './OfertaEducativa';
import { eliminarPerfil, guardarPerfil, usePerfiles, type PerfilHijo } from './perfiles';
import { useConsulta } from './use-consulta';

type Modo = { tipo: 'ver' } | { tipo: 'nuevo' } | { tipo: 'editar'; perfil: PerfilHijo };

/** Datos que viajan al servidor: nunca el alias ni el id local (Ley 1581). */
const solicitudDe = (p: Pick<PerfilHijo, 'fechaNacimiento' | 'sexoRegistrado' | 'municipio'>) => ({
  fechaNacimiento: p.fechaNacimiento,
  sexoRegistrado: p.sexoRegistrado,
  codigoDane: p.municipio.codigoDane,
});

function edadLegible(anios: number, dias: number): string {
  if (anios >= 1) return `${anios} ${anios === 1 ? 'año' : 'años'}`;
  return `${dias} ${dias === 1 ? 'día' : 'días'}`;
}

function PanelHijo({ perfil }: { perfil: PerfilHijo }) {
  const clave = `${perfil.fechaNacimiento}|${perfil.sexoRegistrado}|${perfil.municipio.codigoDane}`;
  const cargar = useCallback(() => api.lineaDeTiempo(solicitudDe(perfil)), [perfil]);
  const { datos, error, cargando } = useConsulta(clave, cargar);

  if (error) return <p className="error tarjeta">{error}</p>;
  if (cargando || !datos) return <LineaDeTiempoCargando />;
  const { perfil: p, bloques } = datos;
  const edad = edadLegible(p.edadAnios, p.edadDias);
  return (
    <>
      <section className="tarjeta resumen-hijo" aria-label="Resumen del perfil">
        <h2>{perfil.alias}</h2>
        <div className="datos">
          <p>
            <span className="edad">{edad}</span> ·{' '}
            {perfil.sexoRegistrado === 'FEMENINO' ? 'Femenino' : 'Masculino'} · {p.municipio.nombre}{' '}
            ({p.municipio.departamento})
          </p>
          <p className="nota">Calculado al {p.fechaReferencia} (hora de Colombia).</p>
        </div>
      </section>
      <LineaDeTiempo
        tramites={datos.tramites}
        perfil={{ ...solicitudDe(perfil), fechaReferencia: p.fechaReferencia }}
        perfilId={perfil.id}
        alias={perfil.alias}
        edad={edad}
      />
      {bloques.colegios.estado === 'ACTIVO' ? (
        <Colegios codigoDane={p.municipio.codigoDane} />
      ) : (
        <BloqueInactivo titulo="Colegios por puntaje Saber 11" bloque={bloques.colegios} />
      )}
      {bloques.educacionSuperior.estado === 'ACTIVO' ? (
        <>
          <Programas codigoDane={p.municipio.codigoDane} />
          <Gratuidad />
        </>
      ) : (
        <BloqueInactivo
          titulo="Educación superior, Gratuidad e ICETEX"
          bloque={bloques.educacionSuperior}
        />
      )}
    </>
  );
}

/** Pantalla principal (IMP-07): perfiles en el navegador + panel del hijo seleccionado. */
export function Aplicacion() {
  const perfiles = usePerfiles();
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>({ tipo: 'ver' });
  const [errores, setErrores] = useState<{ campo: string; mensaje: string }[]>([]);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const actual = perfiles.find((p) => p.id === seleccionado) ?? perfiles[0];
  const formularioAbierto = modo.tipo !== 'ver' || perfiles.length === 0;

  /** El servidor valida el perfil (RF-01) antes de guardarlo en el navegador. */
  async function guardar(perfil: PerfilHijo) {
    setErrores([]);
    setErrorGeneral(null);
    try {
      await api.lineaDeTiempo(solicitudDe(perfil));
    } catch (e) {
      if (e instanceof ErrorApi && e.problema.errores) {
        setErrores(e.problema.errores);
        setErrorGeneral(e.problema.detail);
      } else {
        setErrorGeneral(mensajeDeError(e));
      }
      return;
    }
    guardarPerfil(perfil);
    setSeleccionado(perfil.id);
    setModo({ tipo: 'ver' });
  }

  function cerrarFormulario() {
    setErrores([]);
    setErrorGeneral(null);
    setModo({ tipo: 'ver' });
  }

  return (
    <div className="disposicion">
      <aside aria-label="Perfiles de sus hijos">
        <div className="tarjeta">
          <h2>Sus hijos</h2>
          {perfiles.length === 0 && <p className="nota">Aún no ha agregado ningún perfil.</p>}
          <ul className="lista-perfiles">
            {perfiles.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={
                    p.id === actual?.id && modo.tipo === 'ver' ? 'perfil activo' : 'perfil'
                  }
                  aria-current={p.id === actual?.id ? 'true' : undefined}
                  onClick={() => {
                    setSeleccionado(p.id);
                    cerrarFormulario();
                  }}
                >
                  {p.alias}
                  <span className="nota"> · {p.municipio.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="acciones">
            <button type="button" onClick={() => setModo({ tipo: 'nuevo' })}>
              Agregar hijo
            </button>
            {actual && (
              <>
                <button
                  type="button"
                  className="secundario"
                  onClick={() => setModo({ tipo: 'editar', perfil: actual })}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="secundario peligro"
                  onClick={() => {
                    if (
                      window.confirm(`¿Eliminar el perfil "${actual.alias}" de este navegador?`)
                    ) {
                      eliminarPerfil(actual.id);
                      setSeleccionado(null);
                    }
                  }}
                >
                  Eliminar
                </button>
              </>
            )}
          </div>
        </div>
      </aside>
      <div className="contenido">
        {formularioAbierto ? (
          <>
            {perfiles.length === 0 && (
              <section className="tarjeta primer-paso" aria-labelledby="primer-paso-titulo">
                <h2 id="primer-paso-titulo">Empecemos por su hijo</h2>
                <p>
                  Agregue el primer perfil para ver su línea de tiempo de trámites, los colegios de
                  su municipio y la oferta de educación superior. Solo toma un minuto y los datos se
                  quedan en este navegador.
                </p>
              </section>
            )}
            {errorGeneral && (
              <p className="error tarjeta" role="alert">
                {errorGeneral}
              </p>
            )}
            <FormularioPerfil
              key={modo.tipo === 'editar' ? modo.perfil.id : 'nuevo'}
              inicial={modo.tipo === 'editar' ? modo.perfil : undefined}
              errores={errores}
              onGuardar={guardar}
              onCancelar={perfiles.length > 0 ? cerrarFormulario : undefined}
            />
          </>
        ) : (
          actual && <PanelHijo key={actual.id} perfil={actual} />
        )}
      </div>
    </div>
  );
}
