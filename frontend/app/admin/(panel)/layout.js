'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AdminContext } from '@/components/AdminContext';
import { LotusMark } from '@/components/PublicShell';
import { api, auth } from '@/lib/api';
import { DeptIcon } from '@/components/Icons';
import LangToggle from '@/components/LangToggle';
import { deptName, useLang } from '@/lib/i18n';
import {
  Building2, ClipboardList, Crown, Globe, KeyRound, LayoutDashboard, LogOut, Map, Menu, QrCode, Settings, ShieldCheck, Users,
} from 'lucide-react';

const NAV = [
  { href: '/admin/dashboard', hi: 'डैशबोर्ड', en: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/complaints', hi: 'शिकायतें', en: 'Complaints', icon: ClipboardList },
  { href: '/admin/qr', hi: 'QR कोड', en: 'QR Codes', icon: QrCode, chairman: true },
  { href: '/admin/users', hi: 'विभाग अधिकारी (Sub-admin)', en: 'Department Officers', icon: Users, chairman: true },
  { href: '/admin/departments', hi: 'विभाग', en: 'Departments', icon: Building2, chairman: true },
  { href: '/admin/wards', hi: 'वार्ड', en: 'Wards', icon: Map, chairman: true },
  { href: '/admin/settings', hi: 'वेबसाइट सेटिंग', en: 'Website Settings', icon: Settings, chairman: true },
  { href: '/admin/audit', hi: 'गतिविधि लॉग', en: 'Activity Log', icon: ShieldCheck, chairman: true },
  { href: '/admin/profile', hi: 'पासवर्ड बदलें', en: 'Change Password', icon: KeyRound },
];

export default function PanelLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, lang } = useLang();
  const [admin, setAdmin] = useState(null);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const r = await api('/auth/me');
      setAdmin(r.admin);
    } catch {
      auth.clear();
      router.replace('/admin/login');
    }
  }, [router]);

  useEffect(() => {
    if (!auth.getToken()) {
      router.replace('/admin/login');
      return;
    }
    refresh();
  }, [refresh, router]);

  useEffect(() => setOpen(false), [pathname]);

  if (!admin) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">{t('लोड हो रहा है...', 'Loading...')}</div>;
  }

  const items = NAV.filter((n) => !n.chairman || admin.role === 'chairman');
  const logout = () => {
    auth.clear();
    router.replace('/admin/login');
  };

  return (
    <AdminContext.Provider value={{ admin, refresh }}>
      <div className="min-h-screen bg-slate-50 lg:pl-64 print:pl-0">
        {/* Sidebar */}
        <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-200 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="tiranga h-1" />
          <div className="flex items-center gap-3 border-b border-slate-800 p-4">
            <LotusMark className="h-10 w-10" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="font-extrabold text-white">{t('जन समस्या पोर्टल', 'Grievance Portal')}</div>
              <div className="text-xs text-orange-300">{admin.role === 'chairman' ? t('चेयरमैन पैनल', 'Chairman Panel') : t('विभाग पैनल', 'Department Panel')}</div>
            </div>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {items.map((n) => {
              const active = pathname === n.href || pathname.startsWith(n.href + '/');
              return (
                <Link key={n.href} href={n.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-saffron-600 text-white' : 'hover:bg-slate-800'}`}>
                  <n.icon className="h-5 w-5 shrink-0" />{t(n.hi, n.en)}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-slate-800 p-4 text-sm">
            <div className="font-bold text-white">{admin.name}</div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              {admin.role === 'chairman'
                ? <><Crown className="h-3.5 w-3.5 text-amber-400" /> {t('चेयरमैन', 'Chairman')}</>
                : <><DeptIcon icon={admin.department?.icon} className="h-3.5 w-3.5" /> {deptName(admin.department, lang)}</>}
            </div>
            <LangToggle className="mt-3 w-full justify-center" />
            <div className="mt-2 flex gap-2">
              <Link href="/" target="_blank" className="btn-ghost btn-sm flex-1 bg-slate-800 text-slate-200 hover:bg-slate-700"><Globe className="h-4 w-4" /> {t('साइट', 'Site')}</Link>
              <button onClick={logout} className="btn-sm btn flex-1 bg-red-600/90 text-white hover:bg-red-600"><LogOut className="h-4 w-4" /> {t('लॉगआउट', 'Logout')}</button>
            </div>
          </div>
        </aside>
        {open ? <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} /> : null}

        {/* Topbar (mobile) */}
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg border p-2" aria-label={t('मेनू', 'Menu')}><Menu className="h-5 w-5" /></button>
          <div className="font-extrabold">{t('जन समस्या पोर्टल', 'Grievance Portal')}</div>
          <LangToggle variant="outline" className="ml-auto" />
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </AdminContext.Provider>
  );
}
