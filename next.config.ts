import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Imagen Docker mínima (ver Dockerfile, etapa runner).
  output: 'standalone',
  // Paquetes de Node que no se deben empaquetar en los Route Handlers.
  serverExternalPackages: ['pino', 'pg'],
  poweredByHeader: false,
};

export default nextConfig;
