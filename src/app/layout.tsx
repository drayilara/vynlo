import type { Metadata } from "next";
import { Space_Grotesk, Inter, Caveat } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { VynloToaster } from "@/lib/toast";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: "700",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Vynlo — Create Unlimited UGC Ads. Instantly.",
  description:
    "Turn any product into a scroll-stopping UGC ad in seconds. Join 500+ brands already scaling with Vynlo.",
  openGraph: {
    title: "Vynlo — Create Unlimited UGC Ads. Instantly.",
    description:
      "Turn any product into a scroll-stopping UGC ad in seconds. Join 500+ brands already scaling with Vynlo.",
    siteName: "Vynlo",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vynlo — Create Unlimited UGC Ads. Instantly.",
    description:
      "Turn any product into a scroll-stopping UGC ad in seconds. Join 500+ brands already scaling with Vynlo.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
<link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <VynloToaster />
        <Script id="crisp-widget" strategy="afterInteractive">
          {`window.$crisp=[];window.CRISP_WEBSITE_ID="aa33fd17-3f53-4e76-9294-2b78ed9bc8a5";(function(){d=document;s=d.createElement("script");s.src="https://client.crisp.chat/l.js";s.async=1;d.getElementsByTagName("head")[0].appendChild(s);})();`}
        </Script>
        <Analytics />
      </body>
    </html>
  );
}
