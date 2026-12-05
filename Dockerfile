# syntax=docker/dockerfile:1
# Imagen multi-etapa de Siembra Futuro (OPS-01, ADR-001).

# 1) Dependencias (capa cacheada mientras no cambie package-lock.json)
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2) Herramientas: código fuente + todas las dependencias.
#    La usa el servicio `migrate` (drizzle-kit, seed, índice RAG).
FROM deps AS tools
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1

# 3) Compilación de Next.js en modo standalone
FROM tools AS builder
RUN npm run build

# 4) Imagen final mínima, sin herramientas de desarrollo, usuario sin privilegios
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S siembra && adduser -S siembra -G siembra
COPY --from=builder --chown=siembra:siembra /app/.next/standalone ./
COPY --from=builder --chown=siembra:siembra /app/.next/static ./.next/static
COPY --from=builder --chown=siembra:siembra /app/public ./public
USER siembra
EXPOSE 3000
CMD ["node", "server.js"]
