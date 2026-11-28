# language: es
Característica: Requisitos No Funcionales cuantitativos (NFRs) de Siembra Futuro
  Como equipo de ingeniería de Siembra Futuro
  Quiero verificar objetivamente latencia, throughput, disponibilidad, tolerancia a fallos y privacidad
  Para garantizar que el sistema cumple los acuerdos de nivel de servicio definidos en el SDD

  @NFR-01
  Escenario: Latencia P95 y P99 del motor determinista de LineaDeTiempo
    Dado el servicio NormativaYTramites desplegado con el catálogo oficial cargado en memoria/PostgreSQL
    Cuando se ejecutan consultas concurrentes a una tasa sostenida de 50 RPS durante 5 minutos
    Entonces el percentil P95 de latencia de respuesta es menor o igual a 150 ms
    Y el percentil P99 de latencia de respuesta es menor o igual a 300 ms

  @NFR-02
  Escenario: Latencia P95 y P99 en consulta de catálogos públicos indexados
    Dado el catálogo de ColegioSaber11 y ProgramaSuperior indexado por codigoDane en PostgreSQL
    Cuando se ejecutan consultas paginadas filtradas por Municipio a 50 RPS
    Entonces el percentil P95 de latencia es menor o igual a 250 ms
    Y el percentil P99 de latencia es menor o igual a 500 ms

  @NFR-03
  Escenario: Throughput sostenido y pico con tasa de error controlada
    Dado el sistema bajo una prueba de carga de 10 minutos
    Cuando el tráfico alcanza 100 RPS sostenidos y picos de 250 RPS en endpoints de lectura
    Entonces la tasa de respuestas con error 5xx es menor o igual a 0.5%

  @NFR-04
  Escenario: Tolerancia a fallos ante indisponibilidad de portales gubernamentales
    Dado que las fuentes externas "datos.gov.co" y "SNIES" no responden en 2000 ms o retornan error 503
    Cuando un padre consulta colegios y programas de su Municipio
    Entonces el circuit breaker sirve los datos desde el snapshot local en PostgreSQL sin interrumpir el servicio
    Y el sistema mantiene una disponibilidad mensual objetivo >= 99.5% con RTO <= 300 segundos
    Y el RPO de los catálogos restaurados desde snapshot local no supera las 24 horas

  @NFR-05
  Escenario: Cero PII prohibida (Ley 1581) y 100% de determinismo en reglas
    Dado un mismo perfil de Hijo (FechaNacimiento, SexoRegistrado, Municipio) y una misma fecha de referencia
    Cuando se evalúa la LineaDeTiempo 100 veces consecutivas
    Entonces el 100% de las respuestas son idénticas byte a byte en reglas y estados
    Y el esquema de persistencia almacena 0 campos de documento de identidad o nombre legal real
