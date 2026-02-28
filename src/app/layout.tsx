import type { Metadata } from "next";
import { Inter, Syne } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sandip Ray — Results-Oriented SEO Specialist",
  description:
    "Sandip Ray helps businesses grow through search visibility that turns into real revenue. Book a free SEO audit, consultation, or strategy session.",
  keywords: "SEO specialist, search engine optimization, digital marketing, SEO audit, business growth",
  authors: [{ name: "Sandip Ray" }],
  openGraph: {
    title: "Sandip Ray — SEO Specialist",
    description: "Turn your search presence into real business revenue.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${syne.variable}`}>
      <body>{children}</body>
    </html>
  );
}
