import type { Metadata, Viewport } from "next";
import { AccessibilityBar } from "@/components/layout/accessibility-bar";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rede Conecta Voluntários",
    template: "%s | Rede Conecta Voluntários",
  },
  description:
    "Plataforma mobile-first e acessível que conecta ONGs e voluntários locais, com confirmação imediata e acompanhamento transparente de candidaturas.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Conecta Voluntários",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen flex-col font-sans">
        <AccessibilityBar />
        <Navbar />
        <main id="conteudo-principal" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
