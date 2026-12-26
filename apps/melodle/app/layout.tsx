import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "./site";
import "./globals.css";

const title = "Melodle – Daily Piano Game";
const description =
  "Listen to today’s melody and play it back on a virtual piano. Choose from three difficulty levels, follow sheet music on Easy, or play by ear.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title,
  description,
  alternates: siteUrl ? { canonical: siteUrl } : undefined,
  openGraph: {
    type: "website",
    siteName: "Melodle",
    url: siteUrl,
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

const game = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: "Melodle",
  description,
  url: siteUrl?.href,
  genre: ["Music", "Puzzle"],
  gamePlatform: "Web browser",
  inLanguage: "en",
  isAccessibleForFree: true,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(game).replace(/</g, "\\u003c") }}
        />
        {children}
      </body>
    </html>
  );
}
