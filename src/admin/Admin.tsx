//src\admin\Admin.tsx

import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Link, NavLink, Route, Routes, useLocation} from 'react-router-dom';
import {Boxes, CalendarDays, ClipboardList, ExternalLink, FileText, LayoutDashboard, Menu, MessageSquare, Settings, ShoppingBag, Users, X} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import {brand} from '../brand';
import {AdminProvider, useAdmin} from './AdminProvider';
import {cx} from './ui';
import OverviewPage from './pages/OverviewPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import CustomersPage from './pages/CustomersPage';
import LeadsPage from './pages/LeadsPage';
import BookingsPage from './pages/BookingsPage';
import ContentPage from './pages/ContentPage';
import SettingsPage from './pages/SettingsPage';
import FormsAdmin from './pages/FormsPage';

const nav = [
  {to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true},
  {to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false},
  {to: '/admin/products', label: 'Products', icon: Boxes, end: false},
  {to: '/admin/customers', label: 'Customers', icon: Users, end: false},
  {to: '/admin/leads', label: 'Leads', icon: MessageSquare, end: false},
  {to: '/admin/bookings', label: 'Bookings', icon: CalendarDays, end: false},
  {to: '/admin/forms', label: 'Forms', icon: ClipboardList, end: false},
  {to: '/admin/content', label: 'Content', icon: FileText, end: false},
  {to: '/admin/settings', label: 'Settings', icon: Settings, end: false},
];

/**
 * IMPORTANT: this is a placeholder, not security. Anything checked in the browser can be bypassed.
 * Replace it with a real session check against your backend, and enforce permissions on the server.
 * Until then the admin is only available in development, or when VITE_ADMIN_PREVIEW=true is set.
 */
function useAdminAccess() {
  return import.meta.env.DEV || import.meta.env.VITE_ADMIN_PREVIEW === 'true';
}

function AdminGate({children}: {children: ReactNode}) {
  const allowed = useAdminAccess();

  if (allowed) return <>{children}</>;
  return <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
    <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="font-display text-2xl font-bold">Admin is locked</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Connect sign-in in <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">useAdminAccess</code> to open the dashboard, or set <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">VITE_ADMIN_PREVIEW=true</code> for a private preview.</p>
      <Link to="/" className="mt-6 inline-block text-sm font-semibold text-[var(--brand-primary)]">Back to the site</Link>
    </div>
  </div>;
}

function Shell() {
  const {state} = useAdmin();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);

  const badges = useMemo<Record<string, number>>(() => ({
    '/admin/orders': state.orders.filter(o => o.status === 'pending').length,
    '/admin/leads': state.leads.filter(l => l.status === 'new').length,
    '/admin/bookings': state.bookings.filter(b => b.status === 'requested').length,
  }), [state.orders, state.leads, state.bookings]);

  const current = nav.find(item => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)));

  // Close the mobile menu on navigation and move focus to the new page's heading.
  useEffect(() => {
    setOpen(false);
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    const frame = requestAnimationFrame(() => {
      const heading = mainRef.current?.querySelector<HTMLHeadingElement>('h1');
      if (heading) { heading.tabIndex = -1; heading.focus({preventScroll: true}); }
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return <div className="min-h-screen bg-slate-50 font-sans text-sm text-slate-900 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
    {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true"/>}

    <aside id="admin-navigation" className={cx(
      'fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r border-slate-200 bg-white px-4 py-6 transition-transform duration-200',
      'lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0',
      open ? 'translate-x-0' : '-translate-x-full',
    )}>
      <Link to="/" aria-label={`${brand.name} homepage`} className="mb-8 px-2"><BrandLogo/></Link>
      <p className="mb-3 px-3 text-[10px] font-bold tracking-[.16em] text-slate-400">ADMIN</p>
      <nav aria-label="Admin navigation" className="grid gap-1">
        {nav.map(item => <NavLink key={item.to} to={item.to} end={item.end} className={({isActive}) => cx(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition',
          isActive ? 'bg-[var(--brand-primary)] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        )}>
          <item.icon size={18} aria-hidden="true"/>
          <span className="flex-1">{item.label}</span>
          {badges[item.to] > 0 && <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{badges[item.to]}<span className="sr-only"> need attention</span></span>}
        </NavLink>)}
      </nav>
      <div className="mt-auto pt-8">
        <Link to="/shop" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100">
          <ExternalLink size={16} aria-hidden="true"/>View store
        </Link>
        <p className="px-3 pt-3 text-[11px] leading-5 text-slate-400">Sample data, saved in this browser.</p>
      </div>
    </aside>

    <div className="min-w-0">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
        <div className="flex items-center gap-3">
          <button ref={toggleRef} type="button" className="grid h-9 w-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={open ? 'Close admin menu' : 'Open admin menu'} aria-expanded={open} aria-controls="admin-navigation" onClick={() => setOpen(v => !v)}>
            {open ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <p className="text-xs text-slate-400">Admin <span className="mx-1.5">/</span><strong className="font-semibold text-slate-700">{current?.label ?? 'Overview'}</strong></p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="hidden text-xs font-semibold text-slate-500 hover:text-slate-900 sm:block">My dashboard</Link>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--brand-tint)] text-[11px] font-bold text-[var(--brand-primary)]" title="Admin" aria-label="Signed in as admin">GE</span>
        </div>
      </header>

      <main ref={mainRef} className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8">
        <Routes>
          <Route index element={<OverviewPage/>}/>
          <Route path="orders" element={<OrdersPage/>}/>
          <Route path="products" element={<ProductsPage/>}/>
          <Route path="customers" element={<CustomersPage/>}/>
          <Route path="leads" element={<LeadsPage/>}/>
          <Route path="bookings" element={<BookingsPage/>}/>
          <Route path="forms/*" element={<FormsAdmin/>}/>
          <Route path="content" element={<ContentPage/>}/>
          <Route path="settings" element={<SettingsPage/>}/>
          <Route path="*" element={<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center"><h1 className="text-lg font-semibold">Page not found</h1><Link to="/admin" className="mt-3 inline-block font-semibold text-[var(--brand-primary)]">Back to overview</Link></div>}/>
        </Routes>
      </main>
    </div>
  </div>;
}

/** Mount at <Route path="/admin/*" element={<Admin/>}/>. */
export default function Admin() {
  return <AdminProvider><AdminGate><Shell/></AdminGate></AdminProvider>;
}
