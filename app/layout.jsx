import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata = {
  title: "SIP-AAC USK | Pemesanan Gedung AAC Dayan Dawood",
  description:
    "Informasi fasilitas, kalender ketersediaan, tarif resmi, dan pengajuan pemesanan Gedung AAC Dayan Dawood Universitas Syiah Kuala.",
  icons: {
    icon: "/usk-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body>{children}</body>
    </html>
  );
}
