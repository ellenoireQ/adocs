import type { Metadata } from "next";
import ThemeRegistry from "./theme/ThemeRegistry";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperMind - PDF Inspection & Editing Workspace",
  description: "A web-based PDF workspace for viewing, inspecting, annotating, and manipulating PDF documents",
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
