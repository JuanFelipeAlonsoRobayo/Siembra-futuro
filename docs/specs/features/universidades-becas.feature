# language: es
Característica: Universidades, programas SNIES y elegibilidad a Gratuidad e ICETEX
  Como padre o acudiente de un Hijo de 15 años o más
  Quiero consultar los ProgramaSuperior de mi Municipio y evaluar la EvaluacionGratuidad
  Para planificar el acceso a educación superior con reglas oficiales del MEN e ICETEX

  @RF-04
  Escenario: Consulta de programas universitarios del municipio filtrados por sector
    Dado un Hijo de 16 años en el Municipio con codigoDane "11001"
    Y el catálogo local SNIES/MEN contiene programas activos para "11001"
    Cuando consulta los ProgramaSuperior filtrando por sector "OFICIAL"
    Entonces el sistema retorna únicamente programas con sector "OFICIAL" en el Municipio "11001"
    Y cada programa incluye codigoSnies, institucion, nombrePrograma, nivelFormacion y modalidad

  @RF-04
  Escenario: Destacar oferta técnica, tecnológica y virtual en municipio sin universidad presencial
    Dado un Hijo de 16 años en un Municipio sin programas de nivelFormacion "UNIVERSITARIO" en modalidad "PRESENCIAL"
    Cuando consulta los ProgramaSuperior en OfertaEducativaYBecas
    Entonces el sistema muestra los ProgramaSuperior de nivelFormacion "TECNICO" y "TECNOLOGICO" disponibles en el Municipio
    Y destaca las opciones de modalidad "VIRTUAL" y "DISTANCIA"

  @RF-04
  Escenario: Módulo universitario oculto para menores de 15 años
    Dado un Hijo de 13 años en el Municipio con codigoDane "11001"
    Cuando consulta su LineaDeTiempo completa
    Entonces el bloque de ProgramaSuperior y EvaluacionGratuidad se marca como etapa futura (desde los 15 años)

  @RF-05
  Escenario: Evaluación determinista ELEGIBLE a Política de Gratuidad v8
    Dado un Hijo de 17 años aspirante a una institución de sector "OFICIAL"
    Y declara no tener título profesional previo y pertenecer a grupo Sisbén IV A, B o C
    Cuando solicita la EvaluacionGratuidad en OfertaEducativaYBecas
    Entonces el resultado es "ELEGIBLE"
    Y el sistema cita explícitamente el "Reglamento Operativo de Gratuidad v8, Art. 11"
    Y muestra las líneas informativas vigentes de ICETEX y los criterios de mérito de la Distinción Andrés Bello (Saber 11)

  @RF-05
  Escenario: Evaluación determinista NO_ELEGIBLE por institución privada
    Dado un Hijo de 17 años aspirante a una institución de sector "PRIVADO"
    Cuando solicita la EvaluacionGratuidad en OfertaEducativaYBecas
    Entonces el resultado es "NO_ELEGIBLE" indicando que la política de gratuidad aplica a IES públicas
    Y el sistema muestra las líneas informativas vigentes de ICETEX

  @RF-05
  Escenario: Evaluación determinista REQUIERE_VERIFICACION por criterios insuficientes
    Dado un Hijo de 17 años aspirante a una institución de sector "OFICIAL"
    Y no suministra su grupoSisben ni declara condición de población priorizada
    Cuando solicita la EvaluacionGratuidad en OfertaEducativaYBecas
    Entonces el resultado es "REQUIERE_VERIFICACION"
    Y el sistema detalla los criteriosFaltantes y articulosAplicables del "Reglamento Operativo de Gratuidad v8, Art. 11"
    Y aclara que la validación final corresponde a la IES

  @RF-05
  Escenario: Evaluación determinista ELEGIBLE por estrato socioeconómico aunque el grupo Sisbén no califique
    Dado un Hijo de 17 años aspirante a una institución de sector "OFICIAL"
    Y declara no tener título profesional previo, grupo Sisbén IV "D" y estrato "2"
    Cuando solicita la EvaluacionGratuidad en OfertaEducativaYBecas
    Entonces el resultado es "ELEGIBLE"
    Y el criterio de grupo poblacional se cumple por el numeral 3 del "Reglamento Operativo de Gratuidad v8, Art. 11"

  @RF-05
  Escenario: Evaluación determinista NO_ELEGIBLE cuando ningún grupo poblacional del numeral 3 califica
    Dado un Hijo de 17 años aspirante a una institución de sector "OFICIAL"
    Y declara no tener título profesional previo, grupo Sisbén IV "D", estrato "4" y no pertenecer a una población priorizada
    Cuando solicita la EvaluacionGratuidad en OfertaEducativaYBecas
    Entonces el resultado es "NO_ELEGIBLE"
    Y el sistema indica como criterio no cumplido el grupo poblacional del numeral 3 del "Reglamento Operativo de Gratuidad v8, Art. 11"
