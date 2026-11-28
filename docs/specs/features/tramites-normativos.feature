# language: es
Característica: Registro mínimo de perfil y trámites normativos por edad y sexo
  Como padre o acudiente en Colombia
  Quiero registrar los datos mínimos de mi Hijo y consultar su LineaDeTiempo de trámites
  Para conocer qué TramiteNormativo está VENCIDO, ACTUAL o FUTURO según normas oficiales

  @RF-01
  Escenario: Registro válido de un Hijo cumpliendo Ley 1581 de 2012 y normalización DIVIPOLA
    Dado que un padre ingresa un Alias "Santi", FechaNacimiento "2012-05-10", SexoRegistrado "MASCULINO" y Municipio con codigoDane "5001"
    Cuando solicita generar la LineaDeTiempo del Hijo
    Entonces el sistema normaliza el Municipio a codigoDane "05001" de 5 dígitos y opera sin solicitar ni almacenar documento de identidad en servidor
    Y retorna la edad calculada a la fecha de referencia

  @RF-01
  Escenario: Rechazo de FechaNacimiento futura o Municipio inexistente
    Dado que un padre ingresa un Alias "Luna", FechaNacimiento "2030-01-01", SexoRegistrado "FEMENINO" y Municipio con codigoDane "99999"
    Cuando solicita generar la LineaDeTiempo del Hijo
    Entonces el sistema rechaza el registro con un error de validación indicando fecha futura y código DANE inválido

  @RF-01
  Escenario: Rechazo de FechaNacimiento mayor a 30 años atrás
    Dado que un padre ingresa un Alias "Mateo", FechaNacimiento "1996-11-27", SexoRegistrado "MASCULINO" y Municipio con codigoDane "11001" en la fecha de referencia "2026-11-28"
    Cuando solicita generar la LineaDeTiempo del Hijo
    Entonces el sistema rechaza el registro por superar el límite máximo de 30 años del dominio PerfilFamiliar

  @RF-02
  Escenario: Hijo de 18 años de sexo MASCULINO ve definición de situación militar y cédula
    Dado un Hijo con FechaNacimiento "2008-06-01" y SexoRegistrado "MASCULINO" en la fecha de referencia "2026-11-28"
    Cuando consulta la LineaDeTiempo en el contexto NormativaYTramites
    Entonces el TramiteNormativo "Definición de la situación militar" aparece con EstadoTramite "ACTUAL" y fuente "Ley 1861 de 2017"
    Y el TramiteNormativo "Cédula por primera vez e inscripción para votar" aparece con EstadoTramite "ACTUAL"
    Y el TramiteNormativo "Tarjeta de identidad: primera vez (7 años)" aparece con EstadoTramite "VENCIDO"

  @RF-02
  Escenario: Hija de 18 años de sexo FEMENINO no ve obligación de situación militar
    Dado un Hijo con FechaNacimiento "2008-06-01" y SexoRegistrado "FEMENINO" en la fecha de referencia "2026-11-28"
    Cuando consulta la LineaDeTiempo en el contexto NormativaYTramites
    Entonces el TramiteNormativo "Cédula por primera vez e inscripción para votar" aparece con EstadoTramite "ACTUAL"
    Y el TramiteNormativo "Definición de la situación militar" no aparece como trámite obligatorio

  @RF-02
  Escenario: Recién nacido de 27 días ve Registro civil ACTUAL y a los 32 días VENCIDO
    Dado un Hijo con FechaNacimiento "2026-11-01" y SexoRegistrado "FEMENINO"
    Cuando consulta la LineaDeTiempo en la fecha de referencia "2026-11-28"
    Entonces el TramiteNormativo "Registro civil de nacimiento" aparece con EstadoTramite "ACTUAL"
    Y los trámites "Afiliación del recién nacido a la EPS" y "Esquema de vacunación PAI" aparecen con EstadoTramite "ACTUAL"
    Y el TramiteNormativo "Tarjeta de identidad: primera vez (7 años)" aparece con EstadoTramite "FUTURO"
    Cuando consulta la LineaDeTiempo en la fecha de referencia "2026-12-03"
    Entonces el TramiteNormativo "Registro civil de nacimiento" aparece con EstadoTramite "VENCIDO"

  @RF-02
  Escenario: Hijo de 14 años ve renovación de Tarjeta de identidad ACTUAL y primera vez VENCIDO
    Dado un Hijo con FechaNacimiento "2012-05-10" y SexoRegistrado "MASCULINO" en la fecha de referencia "2026-11-28"
    Cuando consulta la LineaDeTiempo en el contexto NormativaYTramites
    Entonces el TramiteNormativo "Tarjeta de identidad: renovación (14 años)" aparece con EstadoTramite "ACTUAL"
    Y el TramiteNormativo "Tarjeta de identidad: primera vez (7 años)" aparece con EstadoTramite "VENCIDO"
    Y el TramiteNormativo "Inscripción a la prueba Saber 11" aparece con EstadoTramite "FUTURO"

  @RF-06
  Escenario: ExplicacionNormativa generada por RAG con cita literal sin alterar el EstadoTramite determinista
    Dado un Hijo con FechaNacimiento "2008-06-01" y SexoRegistrado "MASCULINO" en la fecha de referencia "2026-11-28"
    Y el motor determinista clasificó el TramiteNormativo "Definición de la situación militar" con EstadoTramite "ACTUAL"
    Cuando el padre solicita la ExplicacionNormativa del trámite asistida por RAG y MCP
    Entonces el sistema entrega una ExplicacionNormativa con resumenClaro y citaLiteral de la "Ley 1861 de 2017"
    Y el EstadoTramite permanece inmutable en "ACTUAL"

  @RF-06
  Escenario: Degradación elegante a ReferenciaNormativa cuando RAG no está disponible
    Dado un TramiteNormativo con EstadoTramite "ACTUAL" calculado por el motor determinista
    Y el servicio de generación RAG supera el tiempo límite o no encuentra fragmento literal
    Cuando el padre consulta el detalle del TramiteNormativo
    Entonces el sistema mantiene el EstadoTramite "ACTUAL" y muestra directamente la ReferenciaNormativa oficial verificada
