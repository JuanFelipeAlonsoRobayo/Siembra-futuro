import type { EstadoVisual } from './estado-visual';

const TRAZO = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.25,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Íconos de estado en SVG en línea (decorativos: el texto del estado siempre acompaña). */
export function IconoEstado({ estado }: { estado: EstadoVisual }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...TRAZO}>
      {estado === 'HECHO' && <path d="M5 12.5l4.5 4.5L19 7.5" />}
      {estado === 'VENCIDO' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5M12 16.5v.01" />
        </>
      )}
      {estado === 'AHORA' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
      {estado === 'FUTURO' && <circle cx="12" cy="12" r="5" />}
    </svg>
  );
}

export function IconoAqui() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...TRAZO}>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.25" />
    </svg>
  );
}
