import { Anton, Space_Grotesk, Permanent_Marker } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const GTM_ID = "GTM-564D38CZ";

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
      <head>
        <Script id="gtm" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
(function(d){var s=d.createElement("script");s.async=true;
s.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";
d.head.appendChild(s);})(document);`}
        </Script>
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
