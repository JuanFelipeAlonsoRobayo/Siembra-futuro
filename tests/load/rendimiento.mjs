import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { setImmediate as siguienteVuelta } from 'node:timers/promises';

const baseUrl = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const config = {
  maxInFlight: positiveInteger('LOAD_MAX_IN_FLIGHT', 100),
  requestTimeoutMs: positiveInteger('LOAD_REQUEST_TIMEOUT_MS', 5000),
  nfr01Rps: positiveInteger('LOAD_NFR01_RPS', 50),
  nfr01Seconds: positiveInteger('LOAD_NFR01_SECONDS', 20),
  nfr02Rps: positiveInteger('LOAD_NFR02_RPS', 50),
  nfr02Seconds: positiveInteger('LOAD_NFR02_SECONDS', 20),
  nfr03Rps: positiveInteger('LOAD_NFR03_RPS', 100),
  nfr03Seconds: positiveInteger('LOAD_NFR03_SECONDS', 60),
  nfr03PeakRps: positiveInteger('LOAD_NFR03_PEAK_RPS', 250),
  nfr03PeakSeconds: positiveInteger('LOAD_NFR03_PEAK_SECONDS', 15),
};

const endpoints = {
  lineaDeTiempo: {
    path: '/api/v1/linea-de-tiempo',
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      fechaNacimiento: '2012-05-10',
      sexoRegistrado: 'FEMENINO',
      codigoDane: '05001',
      fechaReferencia: new Date().toISOString().slice(0, 10),
    }),
  },
  colegios: { path: '/api/v1/municipios/05001/colegios', method: 'GET' },
  programas: { path: '/api/v1/municipios/05001/programas', method: 'GET' },
};

function positiveInteger(name, fallback) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${name} debe ser un entero positivo.`);
  }
  return value;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(endpoint) {
  const started = performance.now();
  try {
    const response = await fetch(`${baseUrl}${endpoint.path}`, {
      method: endpoint.method,
      headers: endpoint.headers,
      body: endpoint.body,
      signal: AbortSignal.timeout(config.requestTimeoutMs),
    });
    await response.arrayBuffer();
    return { status: response.status, latencyMs: performance.now() - started };
  } catch (error) {
    return {
      status: null,
      latencyMs: performance.now() - started,
      transportError: error instanceof Error ? error.name : 'Error',
    };
  }
}

async function checkReady() {
  const response = await request({ path: '/api/v1/ready', method: 'GET' });
  if (response.status !== 200) {
    throw new Error(`GET /api/v1/ready devolvió ${response.status ?? response.transportError}, se esperaba 200.`);
  }
}

async function warmUp() {
  for (const endpoint of Object.values(endpoints)) {
    const response = await request(endpoint);
    if (response.status !== 200) {
      throw new Error(`${endpoint.method} ${endpoint.path} devolvió ${response.status ?? response.transportError} durante el calentamiento.`);
    }
  }
}

async function runPhase({ name, mix, targetRps, seconds }) {
  const intervalMs = 1000 / targetRps;
  const started = performance.now();
  const stopAt = started + seconds * 1000;
  const inFlight = new Set();
  const results = [];
  let slot = 0;
  let schedulerSlotsSkipped = 0;
  let maxInFlightObserved = 0;
  let maxInFlightSlotsSkipped = 0;
  let launched = 0;

  while (started + slot * intervalMs < stopAt) {
    const scheduledAt = started + slot * intervalMs;
    const waitMs = scheduledAt - performance.now();
    // En Windows los temporizadores tienen unos 16 ms de resolución: el último tramo se espera activamente.
    if (waitMs > 20) await sleep(waitMs - 20);
    while (performance.now() < scheduledAt) await siguienteVuelta();

    const now = performance.now();
    if (now >= stopAt) break;
    const missed = Math.floor((now - scheduledAt) / intervalMs);
    // Evita compensar retrasos con ráfagas que distorsionen la tasa objetivo.
    if (missed > 0) {
      slot += missed;
      schedulerSlotsSkipped += missed;
      if (started + slot * intervalMs >= stopAt) break;
    }

    if (inFlight.size >= config.maxInFlight) {
      maxInFlightSlotsSkipped += 1;
      slot += 1;
      continue;
    }

    const task = request(mix[slot % mix.length]).then((result) => {
      results.push(result);
      inFlight.delete(task);
    });
    inFlight.add(task);
    launched += 1;
    maxInFlightObserved = Math.max(maxInFlightObserved, inFlight.size);
    slot += 1;
  }

  const schedulingMs = performance.now() - started;
  await Promise.all(inFlight);
  const elapsedMs = performance.now() - started;
  const latencies = results.map((result) => result.latencyMs).sort((a, b) => a - b);
  const percentile = (p) =>
    latencies.length ? Number(latencies[Math.ceil((p / 100) * latencies.length) - 1].toFixed(2)) : null;
  const http5xx = results.filter((result) => result.status >= 500 && result.status <= 599).length;
  const httpErrors = results.filter((result) => result.status >= 400 && result.status <= 599).length;
  const transportErrors = results.filter((result) => result.status === null).length;
  const successful = results.filter((result) => result.status >= 200 && result.status < 300).length;
  const statuses = {};
  for (const result of results) {
    if (result.status !== null) statuses[result.status] = (statuses[result.status] ?? 0) + 1;
  }

  const count = results.length;
  const serverErrorPercent = count ? Number((http5xx * 100 / count).toFixed(3)) : 0;
  const allErrorPercent = count
    ? Number(((httpErrors + transportErrors) * 100 / count).toFixed(3))
    : 0;
  return {
    name,
    targetRps,
    targetSeconds: seconds,
    targetRequests: targetRps * seconds,
    requestsLaunched: launched,
    requestsCompleted: count,
    schedulerSlotsSkipped,
    maxInFlightSlotsSkipped,
    maxInFlight: config.maxInFlight,
    maxInFlightObserved,
    launchRps: Number((launched * 1000 / schedulingMs).toFixed(2)),
    completedRps: Number((count * 1000 / elapsedMs).toFixed(2)),
    successfulRps: Number((successful * 1000 / elapsedMs).toFixed(2)),
    schedulingMs: Number(schedulingMs.toFixed(2)),
    elapsedMs: Number(elapsedMs.toFixed(2)),
    latencyMs: {
      p50: percentile(50),
      p95: percentile(95),
      p99: percentile(99),
      min: latencies.length ? Number(latencies[0].toFixed(2)) : null,
      max: latencies.length ? Number(latencies.at(-1).toFixed(2)) : null,
    },
    errors: {
      http5xx,
      http5xxPercent: serverErrorPercent,
      http4xxOr5xx: httpErrors,
      transport: transportErrors,
      allErrorPercent,
    },
    statusCodes: statuses,
  };
}

function within(value, limit) {
  return value !== null && value <= limit;
}

function meetsRps(result) {
  return result.completedRps >= result.targetRps;
}

async function main() {
  const startedAt = new Date().toISOString();
  new URL(baseUrl);
  await checkReady();
  await warmUp();

  process.stderr.write('NFR-01: línea de tiempo a tasa nominal…\n');
  const nfr01 = await runPhase({
    name: 'NFR-01 línea de tiempo',
    mix: [endpoints.lineaDeTiempo],
    targetRps: config.nfr01Rps,
    seconds: config.nfr01Seconds,
  });
  nfr01.evaluation = {
    rpsTargetMet: meetsRps(nfr01),
    p95TargetMs: 150,
    p95Met: within(nfr01.latencyMs.p95, 150),
    p99TargetMs: 300,
    p99Met: within(nfr01.latencyMs.p99, 300),
  };

  process.stderr.write('NFR-02: catálogos a tasa nominal…\n');
  const nfr02 = {};
  for (const key of ['colegios', 'programas']) {
    nfr02[key] = await runPhase({
      name: `NFR-02 ${key}`,
      mix: [endpoints[key]],
      targetRps: config.nfr02Rps,
      seconds: config.nfr02Seconds,
    });
    nfr02[key].evaluation = {
      p95TargetMs: 250,
      p95Met: within(nfr02[key].latencyMs.p95, 250),
      p99TargetMs: 500,
      p99Met: within(nfr02[key].latencyMs.p99, 500),
    };
  }

  const combinedReads = [endpoints.lineaDeTiempo, endpoints.colegios, endpoints.programas];
  process.stderr.write('NFR-03: lectura combinada sostenida…\n');
  const sustained = await runPhase({
    name: 'NFR-03 sostenido combinado',
    mix: combinedReads,
    targetRps: config.nfr03Rps,
    seconds: config.nfr03Seconds,
  });
  sustained.evaluation = {
    rpsTargetMet: meetsRps(sustained),
    http5xxMaxPercent: 0.5,
    http5xxTargetMet: sustained.errors.http5xxPercent <= 0.5,
  };

  process.stderr.write('NFR-03: pico combinado…\n');
  const peak = await runPhase({
    name: 'NFR-03 pico combinado',
    mix: combinedReads,
    targetRps: config.nfr03PeakRps,
    seconds: config.nfr03PeakSeconds,
  });
  peak.evaluation = {
    rpsTargetMet: meetsRps(peak),
    http5xxMaxPercent: 0.5,
    http5xxTargetMet: peak.errors.http5xxPercent <= 0.5,
  };

  const cpus = os.cpus();
  const report = {
    startedAt,
    completedAt: new Date().toISOString(),
    baseUrl,
    assumptions: {
      nfr02Rps: '50 RPS por endpoint; el SDD fija latencias para NFR-02, pero no especifica una tasa.',
      nfr03Mix: 'Un tercio de las peticiones a cada endpoint: línea de tiempo, colegios y programas.',
      responseLatency: 'Desde el inicio de fetch hasta consumir el cuerpo HTTP completo; el calentamiento se excluye.',
      completedRps: 'Respuestas completadas dividido por el tiempo total de fase, incluido el drenaje de peticiones en vuelo.',
      concurrencyLimit: 'Las llegadas se omiten cuando se alcanza maxInFlight; se informan para no ocultar carga no generada.',
    },
    environment: {
      platform: os.platform(),
      release: os.release(),
      architecture: os.arch(),
      cpuModel: cpus[0]?.model ?? 'desconocido',
      logicalCpuCount: cpus.length,
      totalMemoryBytes: os.totalmem(),
      freeMemoryBytesAtEnd: os.freemem(),
      node: process.version,
      undici: process.versions.undici,
    },
    configuration: config,
    warmupRequests: Object.values(endpoints).length + 1,
    results: {
      nfr01,
      nfr02,
      nfr03: { sustained, peak },
    },
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
