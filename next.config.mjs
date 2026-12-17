/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permite que o servidor E2E use um diretório de build separado e não
  // colida com o `next dev` normal do projeto.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
