/** Error de validación de un campo del perfil (se acumulan, RF-01). */
export interface ErrorCampoPerfil {
  readonly campo: 'fechaNacimiento' | 'sexoRegistrado' | 'codigoDane' | 'fechaReferencia';
  readonly codigo: string;
  readonly mensaje: string;
}
