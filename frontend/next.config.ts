import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Mỗi người xem hồ sơ riêng. API đọc JWT và trả Cache-Control: no-store.
};

export default nextConfig;
