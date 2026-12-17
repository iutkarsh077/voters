import { Anton, Space_Grotesk, Permanent_Marker } from "next/font/google";
import "./globals.css";

const display = Anton({ subsets: ["latin"], weight: "400", variable: "--f-display" });
const body = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--f-body" });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--f-marker" });

export const metadata = {
  title: "WHO YOU WITH? — live poll",
  description: "Pick your fighter. One phone, one vote.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3ede1",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${marker.variable}`}>
      <body>{children}</body>
    </html>
  );
}
