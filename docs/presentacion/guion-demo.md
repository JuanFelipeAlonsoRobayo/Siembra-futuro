# Guía de Sustentación y Demo en Vivo — Siembra Futuro (Grupo 04 · v1.0.0)

## 1. Cómo abrir la presentación
Abrir `docs/presentacion/index.html` en cualquier navegador (no requiere internet ni servidor):
- **`←` / `→` / `Espacio`:** cambiar de diapositiva.
- **`F`:** pantalla completa (escala automáticamente a 16:9 en cualquier proyector).
- **`N`:** mostrar u ocultar las **notas del presentador** de cada diapositiva.
- **Clic sobre cualquier imagen:** abre zoom en pantalla completa (`Esc` para cerrar).

---

## 2. Reparto sugerido de la exposición (~10–12 min)
| Diapositivas | Tema | Duración |
|---|---|---|
| **1 – 4** | Problema en Colombia, producto en imágenes, evolución E1 → E2 → E3 y roles | ~3 min |
| **5 – 7** | Arquitectura hexagonal, frontera determinista ↔ IA, RAG/MCP y las 9 skills | ~3 min |
| **8 – 11** | Cobertura real (99,66 %), mutación (36/36), rendimiento P95/P99, `/evals` y seguridad (`32→38`) | ~3 min |
| **12 – 13** | Revisión humana (37 hallazgos) + **Demo en vivo** + conclusión | ~3 min |

---

## 3. Preparación 5 minutos antes de exponer
Dejar Docker levantado para evitar esperar builds durante la sustentación:

```bash
cd Siembra-futuro
git checkout entregable-3
docker compose up --build -d --wait
curl -s http://localhost:3000/api/v1/ready
```

Dejar abiertas dos pestañas en el navegador:
1. `docs/presentacion/index.html` (en pantalla completa con `F`).
2. `http://localhost:3000` (la aplicación en vivo).

---

## 4. Comandos exactos para la Demo en Vivo (~2 minutos)

> **Tip de tiempo (truco clave):** `npm run evals:mutacion` corre `npm test` 36 veces (~2 min). **El compañero de la terminal lo lanza en una pestaña aparte al entrar en la Diapositiva 12**; mientras corre, ejecuta los comandos rápidos (A y B) y Edgar muestra la app (D). Al volver a esa pestaña ya verás `Mutantes detectados: 36/36` en vivo sin hacer esperar al jurado.

### A. Mutación (pestaña 1, desde Diap. 12) + Estáticas y cobertura (pestaña 2, ~10 s)
```bash
# Pestaña 1 (lanzar desde Diapositiva 12):
npm run evals:mutacion

# Pestaña 2 (rápido, ~10 s):
npm run lint:arch
npm run openapi:check
npm run skills:check
npm run ui:audit
npm run test:coverage
```
> **Qué destacar:** 101 módulos con 0 violaciones, OpenAPI sincronizado con Zod, 9 skills activas, 0 hallazgos UI y 243 pruebas unitarias con **99,66 % de líneas** (≥ 80 % exigido por archivo).

### B. Seguridad negativa (`38/38`) y BDD (`21 escenarios`) (~4 s)
```bash
npm run test:security
npm run test:bdd
```
> **Qué destacar:** las 38 pruebas negativas atacan la API real (SQL/LIKE, XSS, PII, `Content-Type` 415, 4 cabeceras HTTP y manipulación de estado en `/explicaciones`), y los 21 escenarios Gherkin del Entregable 1 corren sobre el motor real.

### C. Mutación (`36/36`) y reporte de `/evals` (~15 s)
```bash
npm run evals:mutacion
```
> **Qué destacar:** al romper 36 reglas del motor a propósito, nuestras pruebas detectan **36/36 mutantes**. Para los resultados del Grader Determinista vs. Juez LLM y calibración, abrir `evals/reportes/resultados.md`.

### D. Navegador en vivo (`http://localhost:3000`) (máximo 2 min, Edgar)
Antes de exponer, dejar precargada a **"Sofía"** (01/02/2010, femenino, Bogotá). El texto completo está en [`guion-edgar.md`](guion-edgar.md).

1. Crear a **"Mateo"**: 01/06/2008, masculino, **Bogotá (`11001`)**.
2. Mostrar los contadores y **"Usted está aquí"**: cédula y situación militar en *Hágalo ahora*.
3. Marcar **Ya lo hicimos** en la cédula.
4. En *Situación militar*, clic en **Explicar** → cita literal de la Ley 1861/2017; el estado no cambia.
5. En **Gratuidad v8**: **oficial + sin título + Sisbén D + estrato 2** → `ELEGIBLE` (el caso que la IA había negado antes de leer el PDF oficial).
6. Cambiar a **"Sofía"**: Saber 11 en *Hágalo ahora* y colegios de Bogotá por puntaje.
