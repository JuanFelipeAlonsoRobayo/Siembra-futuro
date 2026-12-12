'use client';
import { useId, useState } from 'react';
import type {
  RespuestaEvaluacionGratuidad,
  SolicitudEvaluacionGratuidad,
} from '@/contratos/api-v1';
import { api, mensajeDeError } from './cliente-api';
import { Explicar } from './Explicacion';

type Respuesta<T> = T | '';

const SI_NO = [
  { valor: '', texto: 'Prefiero no responder' },
  { valor: 'no', texto: 'No' },
  { valor: 'si', texto: 'Sí' },
] as const;

const aBooleano = (v: string) => (v === 'si' ? true : v === 'no' ? false : undefined);

/**
 * Evaluación orientativa de la Política de Gratuidad (RF-05, Reglamento v8, Art. 11).
 * Las respuestas no se guardan: se envían una vez para calcular y se olvidan.
 */
export function Gratuidad() {
  const id = useId();
  const [sector, setSector] =
    useState<Respuesta<SolicitudEvaluacionGratuidad['sectorInstitucion']>>('');
  const [titulo, setTitulo] = useState('');
  const [sisben, setSisben] = useState('');
  const [estrato, setEstrato] = useState('');
  const [priorizado, setPriorizado] = useState('');
  const [resultado, setResultado] = useState<RespuestaEvaluacionGratuidad | null>(null);
  const [solicitudEvaluada, setSolicitudEvaluada] = useState<SolicitudEvaluacionGratuidad | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function evaluar(e: React.FormEvent) {
    e.preventDefault();
    if (!sector) {
      setError('Elija el sector de la institución.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const solicitud: SolicitudEvaluacionGratuidad = {
        sectorInstitucion: sector,
        tieneTituloProfesional: aBooleano(titulo),
        grupoSisben: (sisben || undefined) as SolicitudEvaluacionGratuidad['grupoSisben'],
        estrato: (estrato || undefined) as SolicitudEvaluacionGratuidad['estrato'],
        perteneceGrupoPriorizado: aBooleano(priorizado),
      };
      setResultado(await api.gratuidad(solicitud));
      setSolicitudEvaluada(solicitud);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-gratuidad">
      <h2 id="titulo-gratuidad">¿Podría estudiar gratis en una universidad pública?</h2>
      <p className="nota">
        Política de Gratuidad en la Matrícula — Reglamento Operativo v8, Art. 11. Sus respuestas no
        se guardan.
      </p>
      <form onSubmit={evaluar} className="formulario-gratuidad" noValidate>
        <div>
          <label htmlFor={`${id}-sector`}>Sector de la institución a la que aspira</label>
          <select
            id={`${id}-sector`}
            value={sector}
            onChange={(e) => setSector(e.target.value as typeof sector)}
          >
            <option value="">Elija…</option>
            <option value="OFICIAL">Oficial (pública)</option>
            <option value="PRIVADO">Privada</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-titulo`}>¿Ya tiene título profesional universitario?</label>
          <select id={`${id}-titulo`} value={titulo} onChange={(e) => setTitulo(e.target.value)}>
            {SI_NO.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-sisben`}>Grupo del Sisbén IV del hogar</label>
          <select id={`${id}-sisben`} value={sisben} onChange={(e) => setSisben(e.target.value)}>
            <option value="">No sé / prefiero no responder</option>
            {['A', 'B', 'C', 'D'].map((g) => (
              <option key={g} value={g}>
                Grupo {g}
              </option>
            ))}
            <option value="NO_REGISTRADO">No está en el Sisbén</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-estrato`}>Estrato de la vivienda</label>
          <select id={`${id}-estrato`} value={estrato} onChange={(e) => setEstrato(e.target.value)}>
            <option value="">No sé / prefiero no responder</option>
            {['1', '2', '3', '4', '5', '6'].map((n) => (
              <option key={n} value={n}>
                Estrato {n}
              </option>
            ))}
            <option value="SIN_ESTRATO">Sin estrato</option>
          </select>
        </div>
        <div className="ancho-completo">
          <label htmlFor={`${id}-priorizado`}>
            ¿Pertenece a alguna de estas poblaciones: indígena, Rrom, comunidades negras,
            afrocolombianas, raizales o palenqueras, víctima del conflicto, con discapacidad,
            campesina o privada de la libertad?
          </label>
          <select
            id={`${id}-priorizado`}
            value={priorizado}
            onChange={(e) => setPriorizado(e.target.value)}
          >
            {SI_NO.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </select>
          <p className="nota">No le preguntamos cuál: basta con saber si pertenece a alguna.</p>
        </div>
        <div className="acciones ancho-completo">
          <button type="submit" disabled={enviando}>
            {enviando ? 'Evaluando…' : 'Evaluar'}
          </button>
        </div>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {resultado && solicitudEvaluada && (
        <ResultadoGratuidad r={resultado} criterios={solicitudEvaluada} />
      )}
    </section>
  );
}

function ResultadoGratuidad({
  r,
  criterios,
}: {
  r: RespuestaEvaluacionGratuidad;
  criterios: SolicitudEvaluacionGratuidad;
}) {
  const titulos = {
    ELEGIBLE: 'Elegible',
    NO_ELEGIBLE: 'No elegible',
    REQUIERE_VERIFICACION: 'Requiere verificación',
  };
  const grupos = [
    { titulo: 'Cumple', lista: r.criteriosCumplidos },
    { titulo: 'No cumple', lista: r.criteriosNoCumplidos },
    { titulo: 'Falta información', lista: r.criteriosFaltantes },
  ];
  return (
    <div className="resultado-gratuidad" aria-live="polite">
      <p>
        Resultado:{' '}
        <span className={`estado estado-${r.estado.toLowerCase()}`}>{titulos[r.estado]}</span>
      </p>
      {grupos.map(({ titulo, lista }) =>
        lista.length > 0 ? (
          <div key={titulo}>
            <h4>{titulo}</h4>
            <ul>
              {lista.map((c) => (
                <li key={c.codigo}>
                  <strong>Numeral {c.numeral}.</strong> {c.descripcion} <em>{c.detalle}</em>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      <p className="nota">
        Norma aplicable: {r.articulosAplicables.join('; ')} —{' '}
        <a href={r.referenciaNormativa.urlOficial} target="_blank" rel="noreferrer">
          documento oficial
        </a>
        .
      </p>
      <p className="aviso">{r.aviso}</p>
      <Explicar
        tema="GRATUIDAD"
        estado={r.estado}
        contexto={{ tipo: 'GRATUIDAD', criterios }}
        nombre="la evaluación de Gratuidad"
      />
      <h4>Otras opciones de financiación y mérito</h4>
      <ul>
        {r.lineasInformativas.map((l) => (
          <li key={l.urlOficial}>
            <a href={l.urlOficial} target="_blank" rel="noreferrer">
              {l.nombre}
            </a>
            : {l.descripcion}
          </li>
        ))}
      </ul>
    </div>
  );
}
