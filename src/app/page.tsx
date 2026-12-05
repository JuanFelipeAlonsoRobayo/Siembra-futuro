import { Aplicacion } from './_ui/Aplicacion';

export default function Inicio() {
  return (
    <>
      <header className="encabezado">
        <h1>Siembra Futuro</h1>
        <p>
          Lo que su hijo necesita, en el momento justo: trámites, colegios y educación superior.
        </p>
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
