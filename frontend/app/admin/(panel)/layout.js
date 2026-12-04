'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AdminContext } from '@/components/AdminContext';
import { LotusMark } from '@/components/PublicShell';
import { api, auth } from '@/lib/api';
import { DeptIcon } from '@/components/Icons';
import {
  Building2, ClipboardList, Crown, Globe, KeyRound, LayoutDashboard, LogOut, Map, Menu, QrCode, Settings, ShieldCheck, Users,
} from 'lucide-react';

const NAV = [
  { href: '/admin/dashboard', label: 'डैशबोर्ड', icon: LayoutDashboard },
  { href: '/admin/complaints', label: 'शिकायतें', icon: ClipboardList },
  { href: '/admin/qr', label: 'QR कोड', icon: QrCode, chairman: true },
  { href: '/admin/users', label: 'विभाग अधिकारी (Sub-admin)', icon: Users, chairman: true },
  { href: '/admin/departments', label: 'विभाग', icon: Building2, chairman: true },
  { href: '/admin/wards', label: 'वार्ड', icon: Map, chairman: true },
  { href: '/admin/settings', label: 'वेबसाइट सेटिंग', icon: Settings, chairman: true },
  { href: '/admin/audit', label: 'गतिविधि लॉग', icon: ShieldCheck, chairman: true },
  { href: '/admin/profile', label: 'पासवर्ड बदलें', icon: KeyRound },
];

export default function PanelLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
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
    return <div className="flex min-h-screen items-center justify-center text-slate-500">लोड हो रहा है...</div>;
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
            <div className="leading-tight">
              <div className="font-extrabold text-white">जन समस्या पोर्टल</div>
              <div className="text-xs text-orange-300">{admin.role === 'chairman' ? 'चेयरमैन पैनल' : 'विभाग पैनल'}</div>
            </div>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {items.map((n) => {
              const active = pathname === n.href || pathname.startsWith(n.href + '/');
              return (
                <Link key={n.href} href={n.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-saffron-600 text-white' : 'hover:bg-slate-800'}`}>
                  <n.icon className="h-5 w-5 shrink-0" />{n.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-slate-800 p-4 text-sm">
            <div className="font-bold text-white">{admin.name}</div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              {admin.role === 'chairman'
                ? <><Crown className="h-3.5 w-3.5 text-amber-400" /> चेयरमैन</>
                : <><DeptIcon icon={admin.department?.icon} className="h-3.5 w-3.5" /> {admin.department?.name_hi || ''}</>}
            </div>
            <div className="mt-3 flex gap-2">
              <Link href="/" target="_blank" className="btn-ghost btn-sm flex-1 bg-slate-800 text-slate-200 hover:bg-slate-700"><Globe className="h-4 w-4" /> साइट</Link>
              <button onClick={logout} className="btn-sm btn flex-1 bg-red-600/90 text-white hover:bg-red-600"><LogOut className="h-4 w-4" /> लॉगआउट</button>
            </div>
          </div>
        </aside>
        {open ? <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} /> : null}

        {/* Topbar (mobile) */}
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg border p-2" aria-label="मेनू"><Menu className="h-5 w-5" /></button>
          <div className="font-extrabold">जन समस्या पोर्टल</div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </AdminContext.Provider>
  );
}
