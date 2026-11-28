# language: es
Característica: Consulta de colegios del municipio ordenados por puntaje Saber 11
  Como padre o acudiente de un Hijo en edad escolar (3 a 17 años)
  Quiero ver los ColegioSaber11 de mi Municipio ordenados por puntaje global
  Para comparar establecimientos educativos con datos oficiales del ICFES

  @RF-03
  Escenario: Listado ordenado descendentemente por puntaje Saber 11 para hijo de 10 años
    Dado un Hijo de 10 años en el Municipio con codigoDane "05001"
    Y el catálogo local cuenta con registros ICFES 2024-2 para el Municipio "05001"
    Cuando consulta el módulo de colegios en OfertaEducativaYBecas
    Entonces el sistema retorna los ColegioSaber11 del Municipio "05001" ordenados de mayor a menor por puntajeGlobal
    Y cada registro muestra nombre del establecimiento, sector y periodoIcfes

  @RF-03
  Escenario: Módulo de colegios no se activa por defecto fuera del rango de 3 a 17 años
    Dado un Hijo de 2 años en el Municipio con codigoDane "11001"
    Cuando consulta su LineaDeTiempo completa
    Entonces el bloque de ColegioSaber11 no se despliega como recomendación activa
    Y el sistema muestra un aviso indicando que la consulta escolar aplica de 3 a 17 años

  @RF-03
  Escenario: Uso transparente del dataset de respaldo cuando no hay datos 2024
    Dado un Hijo de 12 años en un Municipio sin registros en el archivo ICFES 2024
    Y existe información histórica en el dataset de respaldo "datos.gov.co kgxf-xxbe"
    Cuando consulta el módulo de colegios en OfertaEducativaYBecas
    Entonces el sistema retorna los ColegioSaber11 del dataset de respaldo
    Y muestra explícitamente la fuente y la fecha de corte histórica
