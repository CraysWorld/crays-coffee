import type {NextConfig} from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // The shared SDK uses node-postgres in JS mode. Leave its optional
  // native driver to Node so the server bundle does not require libpq.
  webpack(config,{isServer}){
    if(isServer)config.externals.push({'pg-native':'commonjs pg-native'});
    return config;
  },
  poweredByHeader: false,
  images: {unoptimized: true},
  experimental: {cpus: 1, webpackMemoryOptimizations: true},
  async redirects() {
    return [
      {source: "/locations", destination: "/preorder", permanent: true},
      {source: "/index.html", destination: "/", permanent: true},
      {source: "/:page.html", destination: "/:page", permanent: true},
    ];
  },
  async headers() {
    return [
      {source: "/assets/:path*", headers: [{key: "Cache-Control", value: "public, max-age=31536000, immutable"}]},
      {source: "/:path*", headers: [{key: "X-Content-Type-Options", value: "nosniff"}]},
    ];
  },
};
export default nextConfig;
