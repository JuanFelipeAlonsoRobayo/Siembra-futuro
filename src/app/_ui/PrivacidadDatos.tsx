'use client';
/**
 * Sección "Sus datos y su privacidad" del pie (Ley 1581 de 2012): explica qué se guarda y dónde,
 * y permite borrarlo todo de este navegador. No llama a la API: el servidor no guarda nada.
 */
import { borrarTodosLosPerfiles } from './perfiles';
import { borrarPreferencias } from './preferencias';

function borrarTodo() {
  const confirmado = window.confirm(
    '¿Borrar de este navegador todos los perfiles de sus hijos y lo que marcó como hecho? ' +
      'No se puede deshacer.',
  );
  if (!confirmado) return;
  borrarTodosLosPerfiles();
  borrarPreferencias(); // vuelve a mostrarse la bienvenida, como a un usuario nuevo
}

export function PrivacidadDatos() {
  return (
    <section id="privacidad" className="privacidad" aria-labelledby="privacidad-titulo">
      <h2 id="privacidad-titulo">Sus datos y su privacidad</h2>
      <ul>
        <li>
          <strong>Sin cookies ni cuentas.</strong> No pedimos documentos de identidad ni nombres
          reales.
        </li>
        <li>
          <strong>Qué se guarda:</strong> el apodo, la fecha de nacimiento, el sexo registrado y el
          municipio de cada hijo, y los trámites que marque como hechos.
        </li>
        <li>
          <strong>Dónde:</strong> solo en el almacenamiento local de este navegador. Para calcular
          la línea de tiempo se envían la fecha de nacimiento, el sexo registrado y el código del
          municipio, sin guardarlos; el apodo nunca sale de su equipo.
        </li>
        <li>
          <strong>Cuándo se pierden:</strong> si borra los datos del navegador, usa modo incógnito o
          abre la aplicación en otro equipo o navegador. Cerrar la pestaña no los borra.
        </li>
      </ul>
      <button type="button" className="secundario peligro" onClick={borrarTodo}>
        Borrar todos mis datos
      </button>
    </section>
  );
}
