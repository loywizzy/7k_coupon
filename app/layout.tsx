import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Assuming default next/font is available
import "./globals.css";

// If next/font fails in local, we can fallback to standard fonts
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "7K Re:BIRTH Auto-Redeemer",
    description: "Automated coupon redemption for Seven Knights Re:BIRTH",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={inter.className}>{children}</body>
        </html>
    );
}
