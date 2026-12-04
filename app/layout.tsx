import type { Metadata } from "next";
import ThemeRegistry from "./theme/ThemeRegistry";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperMind | PDF workspace",
  description: "Read, inspect, annotate, and edit PDF documents in one workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
