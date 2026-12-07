import { Aplicacion } from './_ui/Aplicacion';

export default function Inicio() {
  return (
    <>
      <header className="barra-marca">
        <div className="encabezado">
          <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="currentColor" opacity="0.16" />
            <path
              d="M16 26V14m0 0c0-5 4-8 9-8 0 5-4 8-9 8Zm0 4c0-4-3-7-8-7 0 4 3 7 8 7Z"
              stroke="currentColor"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <h1>Siembra Futuro</h1>
            <p>
              Lo que su hijo necesita, en el momento justo: trámites, colegios y educación superior.
            </p>
          </div>
        </div>
      </header>
      <main>
        <Aplicacion />
      </main>
      <footer className="pie">
        <p>
          Prototipo académico. Las reglas son deterministas y citan la norma oficial; los resultados
          son orientativos y no reemplazan a la entidad responsable. No guardamos datos de sus
          hijos: los perfiles viven solo en este navegador.
        </p>
        <p>
          Datos: DANE DIVIPOLA, ICFES Saber 11 y MEN (datos.gov.co); normas del Gestor Normativo de
          Función Pública y de MinEducación.
        </p>
      </footer>
    </>
  );
}
