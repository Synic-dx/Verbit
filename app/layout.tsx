import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Newsreader } from "next/font/google";
import { getServerSession } from "next-auth";
import "./globals.css";
import Providers from "@/app/providers";
import FooterClientWrapper from "@/components/FooterClientWrapper";
import { authOptions } from "@/lib/auth";
import LiveBackground from "@/components/live-background";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.verbit.online"),
  title: "Verbit | IPMAT and CAT Verbal Ability Practice",
  description:
    "Adaptive IPMAT and CAT verbal ability practice. Fresh questions modelled on official IPMAT Indore PYQs, with a VerScore for every topic.",
  applicationName: "Verbit",
  authors: [{ name: "Shinjan Garain", url: "https://shinjangarain.vercel.app" }],
  // Resolved against each page's own path, so query strings never create duplicates.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Verbit", locale: "en_IN", url: "./" },
  twitter: { card: "summary_large_image" },
};

// Plain facts about the product for search engines. Matches the visible landing page.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Verbit",
  url: "https://www.verbit.online",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "en",
  description:
    "Adaptive verbal ability practice for IPMAT and CAT. Questions are generated from retrieved official IPMAT Indore PYQs and scored topic by topic.",
  author: { "@type": "Person", name: "Shinjan Garain", url: "https://shinjangarain.vercel.app" },
};

// Runs before paint so the saved theme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem('verbit-theme');if(t!=='paper'&&t!=='night'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'night':'paper'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='paper'}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" data-theme="paper" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body
        className={`${plexSans.variable} ${plexMono.variable} ${newsreader.variable} antialiased`}
      >
        <LiveBackground />
        <Providers session={session}>{children}</Providers>
        <FooterClientWrapper />
      </body>
    </html>
  );
}
