import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Noto_Serif, Noto_Serif_SC } from 'next/font/google';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

const notoSerif = Noto_Serif({
  subsets: ['vietnamese', 'latin'],
  weight: ['600', '700'],
  variable: '--font-noto-serif',
  display: 'swap',
});

// Không giới hạn subsets: ['latin'] để Google Fonts cấp đầy đủ unicode-range chữ Hán trên quân cờ (帥 将 車 馬 炮...)
const notoSerifSc = Noto_Serif_SC({
  weight: ['700'],
  preload: false,
  variable: '--font-noto-serif-sc',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Cờ Tướng Úp — CoTuongUp-Fun',
  description:
    'Chơi Cờ Tướng Úp (Mystery Xiangqi) & Cờ Tướng truyền thống với giao diện gỗ sơn mài, bộ quân Hồi văn cổ điển, AI công bằng và Trợ lý AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`dark ${beVietnamPro.variable} ${notoSerif.variable} ${notoSerifSc.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased selection:bg-primary/30 selection:text-on-surface">
        {children}
      </body>
    </html>
  );
}
