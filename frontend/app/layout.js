import { Mukta } from 'next/font/google';
import { cookies } from 'next/headers';
import { LangProvider } from '@/lib/i18n';
import './globals.css';

const mukta = Mukta({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-mukta',
  display: 'swap',
});

const getLang = async () => ((await cookies()).get('js_lang')?.value === 'en' ? 'en' : 'hi');

export async function generateMetadata() {
  const en = (await getLang()) === 'en';
  return {
    title: en ? 'Public Grievance Portal | Jan Samasya Nivaran' : 'जन समस्या निवारण पोर्टल | Jan Samasya Nivaran',
    description: en
      ? 'Report problems in your area — electricity, water, sanitation, roads, drains. It goes straight to the concerned department.'
      : 'अपने क्षेत्र की समस्या दर्ज करें — बिजली, पानी, सफाई, सड़क, नाली। सीधे संबंधित विभाग तक पहुँचेगी।',
    icons: { icon: '/bjp-logo.svg' },
  };
}

export const viewport = { themeColor: '#f47b20', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }) {
  const lang = await getLang();
  return (
    // suppressHydrationWarning: browser extensions (jaise ColorZilla ka `cz-shortcut-listen`) <html>/<body> par
    // apne attribute jod dete hain; sirf in do tags ke attribute ka farq nazarandaz hota hai, andar ka nahi
    <html lang={lang} className={mukta.variable} suppressHydrationWarning>
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
