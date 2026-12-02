import localFont from "next/font/local";

export const beVietnam = localFont({
  src: [
    { path: "./fonts/BeVietnamPro-Regular.woff", weight: "400" },
    { path: "./fonts/BeVietnamPro-SemiBold.woff", weight: "600" },
  ],
  display: "swap",
  variable: "--story-body",
});
