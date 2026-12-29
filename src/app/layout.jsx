import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/announcement-bar";
import Footer from "@/components/footer";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://bookmyevent-eight.vercel.app"
).replace(/\/$/, "");
const SITE_TITLE = "bookmyevent — book stalls at Kolkata's biggest events";
const SITE_DESCRIPTION =
  "Kolkata's stall-booking layer. Organizers design their ground map on a free canvas; vendors apply with three stall preferences and get allotted the best available spot — movie-seat style.";

export const metadata = {
  // Absolute base so og:/twitter: image URLs resolve to full URLs for
  // WhatsApp, X, Slack, etc. (falls back to the production Vercel URL).
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s · bookmyevent",
  },
  description: SITE_DESCRIPTION,
  applicationName: "bookmyevent",
  keywords: [
    "bookmyevent",
    "stall booking",
    "Kolkata events",
    "book a stall",
    "event ground map",
    "vendor applications",
  ],
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/logo.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "bookmyevent",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Aerial view of a festival ground at night, lit by rows of stall lights",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/images/og-image.jpg"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${inter.variable}`}>
      <body>
        <StoreProvider>
          <div className="flex min-h-dvh flex-col">
            <Navbar />
            <AnnouncementBar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}
