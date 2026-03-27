import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChordPro Converter",
  description: "Merge timestamped lyrics with chord files into ChordPro format",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
