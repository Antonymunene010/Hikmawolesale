import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hikma Wholesalers — Business Management System",
  description: "Wholesale Order, POS, Inventory, Delivery & Credit Operations (Lamu)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased bg-white text-zinc-900">{children}</body>
    </html>
  );
}
