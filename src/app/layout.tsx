import type { Metadata, Viewport } from "next";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/400-italic.css";
import "@fontsource/spectral/500.css";
import "@fontsource/spectral/600.css";
import "@fontsource/gulzar/400.css";
import "@fontsource/noto-nastaliq-urdu/400.css";
import "@fontsource/noto-nastaliq-urdu/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Islamic Audio Books",
  description: "Turn a book into narrated audio in English or Urdu.",
};

export const viewport: Viewport = {
  themeColor: "#13264a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
