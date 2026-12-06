import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Let phones on the shop Wi-Fi open the dev server by its LAN IP.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
}

export default nextConfig
