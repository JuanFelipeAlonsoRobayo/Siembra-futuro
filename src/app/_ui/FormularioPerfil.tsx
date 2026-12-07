'use client';
import { useCallback, useId, useState } from 'react';
import type { RespuestaMunicipios } from '@/contratos/api-v1';
import { api } from './cliente-api';
import type { PerfilHijo } from './perfiles';
import { useConsulta } from './use-consulta';

type Municipio = RespuestaMunicipios['items'][number];

/** Fecha de hoy en Colombia (AAAA-MM-DD), igual que el reloj del servidor. */
export function hoyEnColombia(): string {
  // auditoria-ui: permitido — solo limita el campo de fecha; el servidor valida y el motor decide.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function restarAnios(fecha: string, anios: number): string {
  const [a, m, d] = fecha.split('-');
  return `${Number(a) - anios}-${m}-${d}`;
}

/**
 * Formulario del perfil (RF-01): alias, fecha de nacimiento, sexo registrado y municipio con
 * autocompletado. Las reglas definitivas (fecha futura, > 30 años, municipio inexistente) las
 * aplica el servidor; aquí solo se guían los campos.
 */
export function FormularioPerfil({
  inicial,
  errores,
  onGuardar,
  onCancelar,
}: {
  inicial?: PerfilHijo;
  errores?: readonly { campo: string; mensaje: string }[];
  onGuardar: (perfil: PerfilHijo) => void;
  onCancelar?: () => void;
}) {
  const id = useId();
  const hoy = hoyEnColombia();
  const [alias, setAlias] = useState(inicial?.alias ?? '');
  const [fechaNacimiento, setFechaNacimiento] = useState(inicial?.fechaNacimiento ?? '');
  const [sexoRegistrado, setSexoRegistrado] = useState(inicial?.sexoRegistrado ?? '');
  const [municipio, setMunicipio] = useState<Municipio | null>(inicial?.municipio ?? null);
  const [texto, setTexto] = useState(
    inicial ? `${inicial.municipio.nombre} (${inicial.municipio.departamento})` : '',
  );
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [faltantes, setFaltantes] = useState<string[]>([]);

  const consulta = texto.trim();
  const buscar = useCallback(() => api.municipios(consulta), [consulta]);
  const sugerencias = useConsulta(
    mostrarSugerencias && consulta.length >= 2 ? consulta : null,
    buscar,
  );

  const errorDe = (campo: string) => errores?.find((e) => e.campo === campo)?.mensaje;

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const pendientes = [
      !alias.trim() && 'alias',
      !fechaNacimiento && 'fecha de nacimiento',
      !sexoRegistrado && 'sexo registrado',
      !municipio && 'municipio (elíjalo de la lista)',
    ].filter((x): x is string => Boolean(x));
    setFaltantes(pendientes);
    if (pendientes.length > 0 || !municipio) return;
    onGuardar({
      id: inicial?.id ?? crypto.randomUUID(),
      alias: alias.trim(),
      fechaNacimiento,
      sexoRegistrado: sexoRegistrado as PerfilHijo['sexoRegistrado'],
      municipio,
    });
  }

  return (
    <form
      className="tarjeta formulario"
      onSubmit={enviar}
      noValidate
      aria-labelledby={`${id}-titulo`}
    >
      <h2 id={`${id}-titulo`}>{inicial ? `Editar a ${inicial.alias}` : 'Agregar un hijo'}</h2>
      <p className="nota">
        No pedimos nombres ni documentos. El alias y el perfil se guardan solo en este navegador.
      </p>

      <label htmlFor={`${id}-alias`}>Alias (cómo lo llama usted)</label>
      <input
        id={`${id}-alias`}
        value={alias}
        maxLength={30}
        onChange={(e) => setAlias(e.target.value)}
        placeholder="Ej.: Hijo mayor"
        autoComplete="off"
      />

      <label htmlFor={`${id}-fecha`}>Fecha de nacimiento</label>
      <input
        id={`${id}-fecha`}
        type="date"
        value={fechaNacimiento}
        min={restarAnios(hoy, 30)}
        max={hoy}
        onChange={(e) => setFechaNacimiento(e.target.value)}
        aria-describedby={errorDe('fechaNacimiento') ? `${id}-fecha-error` : undefined}
      />
      {errorDe('fechaNacimiento') && (
        <p id={`${id}-fecha-error`} className="error">
          {errorDe('fechaNacimiento')}
        </p>
      )}

      <fieldset>
        <legend>Sexo registrado en el documento</legend>
        {(['FEMENINO', 'MASCULINO'] as const).map((s) => (
          <label key={s} className="opcion">
            <input
              type="radio"
              name={`${id}-sexo`}
              value={s}
              checked={sexoRegistrado === s}
              onChange={() => setSexoRegistrado(s)}
            />
            {s === 'FEMENINO' ? 'Femenino' : 'Masculino'}
          </label>
        ))}
      </fieldset>

      <label htmlFor={`${id}-municipio`}>Municipio de residencia</label>
      <div className="autocompletar">
        <input
          id={`${id}-municipio`}
          role="combobox"
          aria-expanded={mostrarSugerencias && Boolean(sugerencias.datos?.items.length)}
          aria-controls={`${id}-sugerencias`}
          aria-autocomplete="list"
          value={texto}
          placeholder="Escriba el nombre o el código DANE"
          autoComplete="off"
          onChange={(e) => {
            setTexto(e.target.value);
            setMunicipio(null);
            setMostrarSugerencias(true);
          }}
        />
        {mostrarSugerencias && consulta.length >= 2 && (
          <ul id={`${id}-sugerencias`} role="listbox" className="sugerencias">
            {sugerencias.cargando && <li className="nota">Buscando…</li>}
            {sugerencias.error && <li className="error">{sugerencias.error}</li>}
            {sugerencias.datos?.items.length === 0 && <li className="nota">Sin resultados</li>}
            {sugerencias.datos?.items.map((m) => (
              <li
                key={m.codigoDane}
                role="option"
                aria-selected={municipio?.codigoDane === m.codigoDane}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMunicipio(m);
                    setTexto(`${m.nombre} (${m.departamento})`);
                    setMostrarSugerencias(false);
                  }}
                >
                  {m.nombre}{' '}
                  <span className="nota">
                    — {m.departamento} · {m.codigoDane}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {errorDe('codigoDane') && <p className="error">{errorDe('codigoDane')}</p>}

      {faltantes.length > 0 && (
        <p className="error" role="alert">
          Falta completar: {faltantes.join(', ')}.
        </p>
      )}
      <div className="acciones">
        <button type="submit">{inicial ? 'Guardar cambios' : 'Agregar'}</button>
        {onCancelar && (
          <button type="button" className="secundario" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
