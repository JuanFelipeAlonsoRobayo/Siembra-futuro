'use client';
import { useState } from 'react';
import type { RespuestaExplicacion, SolicitudExplicacion } from '@/contratos/api-v1';
import { api, mensajeDeError } from './cliente-api';

const MOTIVOS: Record<NonNullable<RespuestaExplicacion['motivoDegradacion']>, string> = {
  SIN_TEXTO_INDEXADO:
    'No hay texto normativo descargado para este tema en el prototipo: consulte la fuente oficial.',
  TIEMPO_AGOTADO: 'El resumen automático tardó demasiado: se muestra solo la cita oficial.',
  GENERADOR_NO_DISPONIBLE:
    'El resumen automático no está disponible: se muestra solo la cita oficial.',
  CITA_NO_VERIFICADA:
    'El resumen automático se descartó porque su cita no coincide con el texto oficial: se muestra la cita oficial.',
};

/** Botón "Explicar" (RF-06): muestra la cita literal de la norma; el estado viene del motor. */
export function Explicar({
  tema,
  estado,
  contexto,
  nombre,
}: {
  tema: string;
  estado: RespuestaExplicacion['estado'];
  contexto: SolicitudExplicacion['contexto'];
  nombre: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<RespuestaExplicacion | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function alPulsar() {
    if (abierto) {
      setAbierto(false);
      return;
    }
    setAbierto(true);
    if (resultado && resultado.estado === estado) return;
    setCargando(true);
    setError(null);
    try {
      setResultado(await api.explicar({ tema, contexto }));
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="explicar">
      <button type="button" className="secundario" aria-expanded={abierto} onClick={alPulsar}>
        {abierto ? 'Ocultar explicación' : 'Explicar'}
        <span className="solo-lectores"> {nombre}</span>
      </button>
      {abierto && (
        <div className="explicacion" aria-live="polite">
          {cargando && <p>Buscando la norma oficial…</p>}
          {error && <p className="error">{error}</p>}
          {resultado && !cargando && <DetalleExplicacion e={resultado} />}
        </div>
      )}
    </div>
  );
}

function DetalleExplicacion({ e }: { e: RespuestaExplicacion }) {
  return (
    <>
      <p className="nota">
        Estado calculado por el motor de reglas: <strong>{e.estado.replace('_', ' ')}</strong>. La
        explicación no lo modifica.
      </p>
      {e.resumenClaro && (
        <div>
          <h4>Resumen en lenguaje claro</h4>
          <p>{e.resumenClaro}</p>
          <p className="nota">
            Generado con IA ({e.modo}) a partir del texto oficial. Es orientativo.
          </p>
        </div>
      )}
      {e.citaLiteral && (
        <figure>
          <figcaption>
            Cita literal{e.articulo ? ` — ${e.articulo}` : ''}
            {e.documento && (
              <>
                {' '}
                de{' '}
                <a href={e.documento.urlOficial} target="_blank" rel="noreferrer">
                  {e.documento.norma}
                </a>
              </>
            )}
          </figcaption>
          <blockquote>{e.citaLiteral}</blockquote>
        </figure>
      )}
      {e.degradado && e.motivoDegradacion && (
        <p className="aviso">{MOTIVOS[e.motivoDegradacion]}</p>
      )}
      <p className="nota">
        Fuente oficial:{' '}
        <a href={e.referenciaNormativa.urlOficial} target="_blank" rel="noreferrer">
          {e.referenciaNormativa.norma}
        </a>{' '}
        ({e.referenciaNormativa.entidad}, verificada el {e.referenciaNormativa.fechaVerificacion}).
      </p>
    </>
  );
}
