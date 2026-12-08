import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

export const metadata: Metadata = {
  title: "Voice2Blueprint AI | Speak Your Idea. Architect Your Future.",
  description:
    "Transform natural-language ideas into structured engineering blueprints, interactive system architecture diagrams, relational schemas, and implementation roadmaps using your voice.",
  keywords: [
    "AI Project Architect",
    "Voice to Blueprint",
    "System Architecture Generator",
    "Software Blueprint",
    "Database Schema Generator",
    "Full-Stack Architecture",
  ],
  authors: [{ name: "Voice2Blueprint AI Engineering Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="bg-[#050811] text-slate-100 min-h-screen antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
