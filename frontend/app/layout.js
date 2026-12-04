import { Mukta } from 'next/font/google';
import './globals.css';

const mukta = Mukta({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-mukta',
  display: 'swap',
});

export const metadata = {
  title: 'जन समस्या निवारण पोर्टल | Jan Samasya Nivaran',
  description: 'अपने क्षेत्र की समस्या दर्ज करें — बिजली, पानी, सफाई, सड़क, नाली। सीधे संबंधित विभाग तक पहुँचेगी।',
  icons: { icon: '/bjp-logo.svg' },
};

export const viewport = { themeColor: '#f47b20', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="hi" className={mukta.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
