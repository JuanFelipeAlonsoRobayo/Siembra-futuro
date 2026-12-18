# Guion de Edgar — diapositivas 10 a 12 y demo de la app

Total: unos 3 minutos de diapositivas y máximo 2 de demo.

## 1. Guiones (cerca de 1 minuto cada uno)

**10. Evals**
> "Si la IA escribe el código, ¿quién la revisa a ella? Le dimos 20 tareas reales de mantenimiento y evaluamos cada solución con dos jueces. Uno es determinista: compila, revisa la arquitectura y ejecuta pruebas. El otro es un modelo de lenguaje que lee el código con una rúbrica. Los dos coincidieron en aprobar 19 de 20.
>
> Después sembramos seis defectos a propósito. El determinista encontró cuatro; se le escaparon dos que no rompen nada al ejecutar, como guardar datos en los logs. El modelo encontró los seis.
>
> ¿Y la persona? Esa fui yo. Califiqué doce casos a ciegas y aprobé cinco de los seis defectos. Leer código y decir 'se ve bien' es muy fácil. Por eso no confiamos en un solo filtro: combinamos los dos jueces, la mutación y la revisión humana."

**11. Seguridad**
> "Aquí atacamos nuestra propia aplicación, con 38 pruebas de cinco tipos. Primero, inyección: escribimos comandos SQL, como borrar una tabla, en el buscador y los filtros. Segundo, datos personales: enviamos cédulas y nombres para comprobar que el sistema los rechaza y no los deja en los logs. Tercero, intentamos engañar a la IA con instrucciones escondidas. Cuarto, abusamos de la API con fechas imposibles y mensajes gigantes. Y quinto, buscamos que un error revelara detalles internos.
>
> Antes de corregir, pasó 32 de 38. La falla más grave fue de lógica: el motor calculaba que un trámite era futuro, pero un atacante podía enviar 'vencido' y la aplicación lo explicaba así. Ahora el servidor no le cree al cliente: recalcula el estado. Las otras cinco eran el formato de los mensajes y cuatro cabeceras de seguridad. Hoy pasan las 38."

**12. Revisión humana**
> "Todo esto quedó en un registro de 37 hallazgos, cada uno con evidencia, corrección y prevención. Les cuento tres.
>
> Primero, la IA dejaba sin gratuidad a hogares con Sisbén D, aunque el reglamento también acepta los estratos 1 a 3. Una familia habría recibido un 'no' equivocado. Lo encontramos leyendo el documento oficial.
>
> Segundo, inventó el enlace de la Ley 1861. Se veía perfecto, pero no existía.
>
> Tercero, reportaba más del 99 % de cobertura porque había excluido una capa completa del sistema, donde un archivo tenía cero.
>
> La lección: la IA se equivoca con mucha seguridad, y nuestro trabajo fue exigirle evidencia. Ahora veamos las pruebas y la plataforma en vivo."

## 2. Demo de la app (máximo 2 min, Bogotá)

| Tiempo | Acción | Qué decir |
|---|---|---|
| 0:00–0:30 | **Agregar hijo**: alias "Mateo", 01/06/2008, Masculino, escribir `bogota` y elegir **BOGOTÁ, D.C.**, **Agregar**. | "Soy papá de un joven de 18 años y vivimos en Bogotá. Solo me piden un apodo, la fecha, el sexo registrado y el municipio. Sin cuenta ni cédula, y el apodo nunca sale del navegador." |
| 0:30–0:50 | Mostrar los contadores y bajar a **Usted está aquí**. | "El rojo indica que ya pasó la edad que fija la norma, no que no lo hayamos hecho. En azul está lo que toca ahora: cédula y situación militar." |
| 0:50–1:00 | Marcar **Ya lo hicimos** en la cédula. | "La cédula ya la sacamos: la marco y queda como hecha." |
| 1:00–1:25 | **Explicar** en situación militar. | "El estado lo calcula el motor de reglas. La IA solo lo explica, y abajo está la cita literal de la Ley 1861." |
| 1:25–1:45 | Bajar a **Gratuidad**: Oficial, No, Sisbén D, estrato 2, **Evaluar**. | "Este es el caso que les conté, en el que la IA se había equivocado. Hoy responde bien: elegible." |
| 1:45–2:00 | Cambiar a **Sofía** (precargada): Saber 11 y colegios. | "Con mi hija de 16 cambia todo: le toca Saber 11 y veo los colegios de Bogotá por puntaje. Lo que tu hijo necesita, en el momento justo." |

**Si vas tarde:** omite Gratuidad y pasa directo a Sofía.

**Evitar en vivo:** "Explicar" en cédula, vacunación o Saber 11, porque no tienen norma indexada y solo muestran un aviso.

**Preparación:**
1. Abrir Docker Desktop, ejecutar `docker compose up -d --wait` (**sin `--build`** en el equipo de Edgar, ver abajo) y abrir `http://localhost:3000`.
2. Cerrar la bienvenida y el aviso, y precargar "Sofía": 01/02/2010, Femenino, Bogotá.
3. Crear a Mateo, pulsar **Explicar** en situación militar para dejar la respuesta de Gemini en caché, y eliminarlo. No reiniciar la app después, porque la caché se pierde.
4. Respaldo: si Gemini falla, la app muestra solo la cita oficial. En ese caso, decir: "El estado lo calcula el motor de reglas. Aquí el resumen de la IA no está disponible, y el sistema no inventa: muestra la cita literal de la Ley 1861." Si falla la app, usar las capturas de `docs/entregable-2/capturas/`.

**Problema en el equipo de Edgar (18 de diciembre):** Avast intercepta las conexiones HTTPS y Docker no confía en su certificado. Por eso fallan `docker compose up --build` (no descarga las fuentes de Google) y el resumen de Gemini. La imagen ya construida funciona y corresponde al código actual. Para mostrar el resumen de la IA, usar el equipo de un compañero sin Avast o resolver antes el certificado.

## 3. Preguntas probables
- **¿Por qué el acuerdo humano-juez fue de 50 %?** Un solo calificador y 12 casos; kappa 0. No valida al juez, pero muestra que leer no basta.
- **¿Cómo midieron la consistencia de 100 % del determinista?** No hay una corrida repetida que la respalde. Respuesta honesta: ejecuta chequeos fijos, sin un modelo de por medio; la que sí medimos en dos corridas fue la del juez, 92,3 %.
- **¿El juez LLM se equivoca?** Sí: rechazó una refactorización correcta (C-07) y la aprobó en la segunda corrida.
- **¿Qué falta en seguridad?** Límite de tasa, una CSP sin `unsafe-inline` y una prueba de intrusión externa.
- **¿Con 38 de 38 ya es seguro?** No: una auditoría posterior encontró tres riesgos más (logs, límite del cuerpo y PostgreSQL expuesto), ya corregidos.
- **¿Los datos de colegios son actuales?** Son del periodo 2022-4, el disponible en datos abiertos; la pantalla lo avisa.
