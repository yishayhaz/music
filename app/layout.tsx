import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Music",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="scheme-light-dark">
      <body>{children}</body>
    </html>
  );
}
