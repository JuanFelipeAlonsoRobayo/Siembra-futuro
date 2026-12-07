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

/** Logo de la marca (brote): hereda el color del texto. */
export function IconoLogo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="currentColor" opacity="0.16" />
      <path
        d="M16 26V14m0 0c0-5 4-8 9-8 0 5-4 8-9 8Zm0 4c0-4-3-7-8-7 0 4 3 7 8 7Z"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export type TemaGuia = 'PERFIL' | 'LINEA' | 'ESTUDIO' | 'PRIVACIDAD';

/** Íconos de la bienvenida y del aviso de privacidad (decorativos, siempre con texto). */
export function IconoGuia({ tema }: { tema: TemaGuia }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...TRAZO}>
      {tema === 'PERFIL' && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
        </>
      )}
      {tema === 'LINEA' && (
        <>
          <path d="M6 4v16" />
          <circle cx="6" cy="7" r="2" />
          <circle cx="6" cy="17" r="2" />
          <path d="M11 7h8M11 17h6" />
        </>
      )}
      {tema === 'ESTUDIO' && (
        <>
          <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z" />
          <path d="M7 11.5V16c1.5 1.3 3 2 5 2s3.5-.7 5-2v-4.5" />
        </>
      )}
      {tema === 'PRIVACIDAD' && (
        <>
          <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
          <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
        </>
      )}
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
