'use client';
import type { RespuestaLineaDeTiempo } from '@/contratos/api-v1';
import { Explicar } from './Explicacion';

type Item = RespuestaLineaDeTiempo['tramites']['items'][number];

const GRUPOS = [
  {
    estado: 'ACTUAL',
    titulo: 'Para hacer ahora',
    descripcion: 'La edad de su hijo está dentro del plazo.',
  },
  {
    estado: 'VENCIDO',
    titulo: 'Plazo vencido',
    descripcion: 'Si aún no lo hizo, consulte con la entidad cómo ponerse al día.',
  },
  {
    estado: 'FUTURO',
    titulo: 'Más adelante',
    descripcion: 'Trámites que le corresponderán en los próximos años.',
  },
] as const;

function rango({ minValor, maxValor, unidad }: Item['rangoEdad']): string {
  const u = unidad === 'DIAS' ? 'días' : 'años';
  if (unidad === 'ANIOS' && maxValor === 0) return 'antes de cumplir 1 año';
  return minValor === maxValor ? `a los ${minValor} ${u}` : `de ${minValor} a ${maxValor} ${u}`;
}

/** Línea de tiempo de trámites (RF-02) agrupada por estado, con enlace oficial y "Explicar". */
export function LineaDeTiempo({ tramites }: { tramites: RespuestaLineaDeTiempo['tramites'] }) {
  return (
    <section className="tarjeta" aria-labelledby="titulo-tramites">
      <h2 id="titulo-tramites">Trámites oficiales</h2>
      <p className="nota">
        Calculados con reglas fijas a partir de la edad y el sexo registrado (catálogo{' '}
        {tramites.versionCatalogo}).
      </p>
      {GRUPOS.map(({ estado, titulo, descripcion }) => {
        const items = tramites.items.filter((i) => i.estado === estado);
        if (items.length === 0) return null;
        return (
          <div key={estado} className={`grupo grupo-${estado.toLowerCase()}`}>
            <h3>
              {titulo} <span className="contador">{items.length}</span>
            </h3>
            <p className="nota">{descripcion}</p>
            <ul className="lista-tramites">
              {items.map((item) => (
                <li key={item.codigo}>
                  <div className="cabecera-item">
                    <span className={`estado estado-${item.estado.toLowerCase()}`}>
                      {item.estado}
                    </span>
                    <strong>{item.nombre}</strong>
                  </div>
                  <p className="nota">
                    {item.entidad} · {rango(item.rangoEdad)} ·{' '}
                    <a href={item.referenciaNormativa.urlOficial} target="_blank" rel="noreferrer">
                      {item.referenciaNormativa.norma}
                    </a>
                  </p>
                  <Explicar tema={item.codigo} estado={item.estado} nombre={item.nombre} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
