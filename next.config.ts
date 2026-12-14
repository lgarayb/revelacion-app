import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components desactivado: el proyecto usa ISR clásico
  // (export const revalidate) y route handlers con Mongoose.
  poweredByHeader: false,
};

export default nextConfig;