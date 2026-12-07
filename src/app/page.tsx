import { Aplicacion } from './_ui/Aplicacion';
import { AvisoAlmacenamiento } from './_ui/AvisoAlmacenamiento';
import { Bienvenida, BotonComoFunciona } from './_ui/Bienvenida';
import { IconoLogo } from './_ui/Iconos';
import { PrivacidadDatos } from './_ui/PrivacidadDatos';

export default function Inicio() {
  return (
    <>
      <header className="barra-marca">
        <div className="encabezado">
          <IconoLogo />
          <h1>Siembra Futuro</h1>
          <p className="encabezado-lema">
            Lo que su hijo necesita, en el momento justo: trámites, colegios y educación superior.
          </p>
          <BotonComoFunciona />
        </div>
      </header>
      <main>
        <Aplicacion />
      </main>
      <footer className="pie">
        <PrivacidadDatos />
        <p>
          Prototipo académico. Las reglas son deterministas y citan la norma oficial; los resultados
          son orientativos y no reemplazan a la entidad responsable.
        </p>
        <p>
          Datos: DANE DIVIPOLA, ICFES Saber 11 y MEN (datos.gov.co); normas del Gestor Normativo de
          Función Pública y de MinEducación.
        </p>
      </footer>
      <Bienvenida />
      <AvisoAlmacenamiento />
    </>
  );
}
