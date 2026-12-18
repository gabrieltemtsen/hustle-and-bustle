import "./globals.css";
import type { Metadata } from "next";
import { Bebas_Neue, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { EVENT } from "@/lib/event";

const display = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: `${EVENT.brand}: ${EVENT.name} — ${EVENT.dateLabel}`,
  description: EVENT.description,
  openGraph: {
    title: `${EVENT.brand}: ${EVENT.name}`,
    description: EVENT.description,
    images: [
      {
        url: "/playground-after-dark-flyer.jpg",
        width: 899,
        height: 1024,
        alt: `${EVENT.brand} presents ${EVENT.name}`,
      },
    ],
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-body">
        <ConvexClientProvider>
          {children}
          <Toaster richColors position="top-center" />
        </ConvexClientProvider>
      </body>
    </html>
  );
}
