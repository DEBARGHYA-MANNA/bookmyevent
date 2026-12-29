import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/announcement-bar";
import Footer from "@/components/footer";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: {
    default: "bookmyevent — book stalls at Kolkata's biggest events",
    template: "%s · bookmyevent",
  },
  description:
    "Kolkata's stall-booking layer. Organizers design their ground map on a free canvas; vendors apply with three stall preferences and get allotted the best available spot — movie-seat style.",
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
