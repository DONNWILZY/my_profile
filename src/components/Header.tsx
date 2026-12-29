//src\components\Header.tsx

import {useCallback, useEffect, useRef, useState, type MouseEvent} from 'react';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, BookOpen, CalendarDays, ChevronDown, Code2, FileText, Home, LayoutDashboard, Megaphone, Menu,
  MessageSquare, Mic, Newspaper, ShoppingBag, User, Users, X, type LucideIcon,
} from 'lucide-react';
import {brand} from '../brand';
import BrandLogo from './BrandLogo';
import './navigation.css';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const groups = [
  {label:'Services', links:[['/software-development','Software development'],['/marketing','Digital marketing'],['/speaking','Speaking & workshops'],['/courses','Courses'],['/digital-products','Digital products']]},
  {label:'Insights', links:[['/blog','Blog'],['/events','Events'],['/community','Community'],['/dashboard','My dashboard']]},
];

/** Main links shown first in the mobile menu. */
const primary: [path: string, label: string, icon: LucideIcon][] = [
  ['/', 'Home', Home], ['/about', 'About me', User], ['/profile', 'Profile', BadgeCheck], ['/shop', 'Shop', ShoppingBag], ['/contact', 'Contact', MessageSquare],
];

/** Icon and one-line hint for each grouped link in the mobile menu. */
const linkMeta: Record<string, {icon: LucideIcon; hint: string}> = {
  '/software-development': {icon: Code2, hint: 'Products & case studies'},
  '/marketing': {icon: Megaphone, hint: 'Strategy & growth'},
  '/speaking': {icon: Mic, hint: 'Talks, panels & training'},
  '/courses': {icon: BookOpen, hint: 'Individual & cohort learning'},
  '/digital-products': {icon: FileText, hint: 'Platforms & downloads'},
  '/blog': {icon: Newspaper, hint: 'Ideas worth revisiting'},
  '/events': {icon: CalendarDays, hint: 'Talks & appearances'},
  '/community': {icon: Users, hint: 'Connect & collaborate'},
  '/dashboard': {icon: LayoutDashboard, hint: 'Saved items & study plans'},
};
const mobileLabels: Record<string, string> = {
  '/software-development':'Software development', '/marketing':'Marketing', '/speaking':'Speaking',
};

/* ---------- Tailwind classes for the drawer ---------- */

// The native <dialog> fills the viewport. The page behind dims and blurs by --drawer-backdrop (0 to 1),
// which the swipe position drives (see the scroll listener below). Scroll containment keeps the page still.
const drawerCls = cx(
  'm-0 h-auto max-h-none w-auto max-w-none inset-0 overflow-visible border-0 bg-transparent p-0',
  '[--drawer-width:min(26rem,88dvw,100dvw_-_24px)] [--drawer-backdrop:0] [&:modal]:overscroll-contain',
  'backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-[color:var(--brand-navy)]',
  'backdrop:opacity-[calc(var(--drawer-backdrop)*0.62)] backdrop:[backdrop-filter:blur(calc(var(--drawer-backdrop)*5px))]',
);

// A horizontal scroll-snap track: an empty spacer (the "closed" stop) then the sheet (the "open" stop).
// Swiping the sheet away is just scrolling back to the spacer.
const trackCls = cx(
  'relative grid grid-cols-[100%_var(--drawer-width)] snap-x snap-mandatory overflow-x-scroll overscroll-none',
  '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-safe:scroll-smooth',
  "before:snap-start before:content-['']",
);

// Smooth open/close for the Services and Insights groups (animates the ::details-content box).
const detailsCls = cx(
  'group rounded-2xl border border-slate-200 bg-white',
  '[&::details-content]:[interpolate-size:allow-keywords] [&::details-content]:overflow-clip [&::details-content]:[contain:layout]',
  '[&:not([open])::details-content]:[block-size:0]',
  'motion-safe:[&::details-content]:[transition-property:block-size,content-visibility,display]',
  'motion-safe:[&::details-content]:[transition-duration:.3s] motion-safe:[&::details-content]:[transition-timing-function:ease-in-out]',
  'motion-safe:[&::details-content]:[transition-behavior:allow-discrete]',
);

export default function Header({inverse=false}: {inverse?: boolean}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string|null>(null);
  const location = useLocation();
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const navigated = useRef(false);

  /* ----- mobile drawer ----- */

  // Closing = swiping the sheet back off-screen. The observer below calls dialog.close() once it has left,
  // so the slide-out is always visible, whether the user swiped, tapped outside, or pressed Close or Esc.
  const closeMenu = useCallback(() => {
    const modal = dialog.current, track = scroller.current;
    if (!modal?.open) return;
    if (!track || track.scrollLeft < 2) { modal.close(); return; }
    track.scrollTo({left: 0, behavior: 'auto'});
    window.setTimeout(() => { if (modal.open && track.scrollLeft < 2) modal.close(); }, 450);
  }, []);

  function openMenu() {
    const modal = dialog.current, track = scroller.current;
    if (!modal || modal.open) return;
    navigated.current = false;
    setExpanded(null);
    modal.style.setProperty('--drawer-backdrop', '0');
    modal.showModal();
    setOpen(true);
    closeButton.current?.focus({preventScroll: true});
    track?.scrollTo({left: track.scrollWidth, behavior: 'auto'});
  }

  function afterClose() {
    setOpen(false);
    dialog.current?.style.setProperty('--drawer-backdrop', '0');
    scroller.current?.scrollTo({left: 0, behavior: 'instant'});
    if (navigated.current) {
      navigated.current = false;
      document.getElementById('main-content')?.focus({preventScroll: true});
    }
  }

  function navigateFromMenu(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    navigated.current = true;
    closeMenu();
  }

  // Close the dialog once the sheet has fully left the screen.
  useEffect(() => {
    const modal = dialog.current, panel = sheet.current;
    if (!modal || !panel) return;
    const threshold = 1 / window.innerWidth;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      if (entry.intersectionRatio < threshold && modal.open) modal.close();
    }, {root: modal, threshold: [threshold, 1]});
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  // Fade the page dim in and out as the sheet moves (0 = closed, 1 = fully open).
  useEffect(() => {
    const modal = dialog.current, track = scroller.current;
    if (!modal || !track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = track.scrollWidth - track.clientWidth;
      modal.style.setProperty('--drawer-backdrop', String(max > 0 ? Math.min(1, track.scrollLeft / max) : 0));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    track.addEventListener('scroll', onScroll, {passive: true});
    return () => { track.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    setExpanded(null);
    closeMenu();
  }, [location, closeMenu]);

  /* ----- desktop dropdowns ----- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !expanded) return;
      root.current?.querySelector<HTMLButtonElement>(`[data-group="${expanded}"]`)?.focus();
      setExpanded(null);
    };
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setExpanded(null);
    };
    const media = window.matchMedia('(min-width: 1100px)');
    const onResize = () => {
      setExpanded(null);
      if (dialog.current?.open) dialog.current.close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    media.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      media.removeEventListener('change', onResize);
    };
  }, [expanded]);

  const isActivePath = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return <header ref={root} className="site-header" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) setExpanded(null);
  }}>
    <a className="skip-navigation" href="#main-content" onClick={event => {
      event.preventDefault();
      document.getElementById('main-content')?.focus();
      document.getElementById('main-content')?.scrollIntoView({block:'start'});
    }}>Skip to content</a>
    <div className="site-header-inner">
      <Link to="/" className="site-brand" aria-label={`${brand.fullName} home`}><BrandLogo variant={inverse ? 'inverse' : 'default'}/></Link>
      <button className="navigation-toggle" type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-haspopup="dialog" aria-label="Open navigation" onClick={openMenu}><Menu size={23}/></button>
      <div id="site-navigation" className="site-navigation">
        <nav className="site-nav-links" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink><NavLink to="/about">About</NavLink><NavLink to="/profile">Profile</NavLink><NavLink to="/shop">Shop</NavLink>
          {groups.map(group => {
            const isExpanded = expanded === group.label;
            const active = group.links.some(([path]) => isActivePath(path));
            return <div key={group.label} className="navigation-group"><button type="button" data-group={group.label} className={active ? 'is-active' : ''} aria-expanded={isExpanded} aria-controls={'navigation-' + group.label.toLowerCase()} onClick={() => setExpanded(isExpanded ? null : group.label)}>{group.label}<ChevronDown size={14} className={isExpanded ? 'is-rotated' : ''}/></button><div hidden={!isExpanded} id={'navigation-' + group.label.toLowerCase()} className="navigation-dropdown">{group.links.map(([to,label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</div></div>;
          })}
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="navigation-actions"><NavLink to="/login" className="navigation-login">Log in</NavLink><Link to="/book" className="navigation-book">Book a session</Link></div>
      </div>
    </div>

    {/* Mobile menu: a native modal dialog that slides in from the right and can be swiped away. */}
    <dialog
      ref={dialog}
      id="mobile-navigation"
      className={drawerCls}
      aria-labelledby="mobile-navigation-title"
      onCancel={event => { if (event.cancelable) { event.preventDefault(); closeMenu(); } }}
      onClose={afterClose}
      onClick={event => { if (!sheet.current?.contains(event.target as Node)) closeMenu(); }}
    >
      <div ref={scroller} className={trackCls}>
        <div ref={sheet} className="grid h-[100svh] snap-end grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-l-[2rem] bg-white text-slate-900 shadow-[-24px_0_60px_-24px_rgb(0_0_0/0.4)]">

          <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-[max(1.5rem,env(safe-area-inset-top))]">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[var(--brand-primary)]">{brand.name}</p>
              <h2 id="mobile-navigation-title" className="font-display text-2xl font-bold tracking-tight">Explore the site</h2>
            </div>
            <button ref={closeButton} type="button" aria-label="Close navigation" onClick={closeMenu}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 active:scale-95">
              <X size={22} aria-hidden="true"/>
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="overflow-y-auto overscroll-contain px-3 pb-6">
            <ul className="grid gap-1">
              {primary.map(([to, label, Icon]) => <li key={to}>
                <NavLink to={to} end={to === '/'} onClick={navigateFromMenu}
                  className={({isActive}) => cx('flex items-center gap-3.5 rounded-2xl px-3 py-2.5 text-[17px] font-semibold transition active:scale-[.99]', isActive ? 'bg-[var(--brand-tint)] text-[var(--brand-primary)]' : 'text-slate-800 hover:bg-slate-50')}>
                  {({isActive}) => <>
                    <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl transition', isActive ? 'bg-[var(--brand-primary)] text-white' : 'bg-slate-100 text-slate-600')}><Icon size={20} aria-hidden="true"/></span>
                    {label}
                  </>}
                </NavLink>
              </li>)}
            </ul>

            <div className="mt-4 grid gap-2 border-t border-slate-100 px-1 pt-4">
              {groups.map(group => <details key={group.label} open={group.links.some(([path]) => isActivePath(path))} className={detailsCls}>
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                  <ChevronDown size={16} aria-hidden="true" className="-rotate-90 text-slate-400 transition-transform group-open:rotate-0 motion-reduce:transition-none"/>
                  {group.label}
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">{group.links.length}</span>
                </summary>
                <ul className="grid gap-0.5 px-2 pb-2">
                  {group.links.map(([to, label]) => {
                    const meta = linkMeta[to];
                    return <li key={to}>
                      <NavLink to={to} onClick={navigateFromMenu}
                        className={({isActive}) => cx('flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition', isActive ? 'bg-[var(--brand-tint)]' : 'hover:bg-slate-50')}>
                        {({isActive}) => <>
                          {meta && <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', isActive ? 'bg-[var(--brand-primary)] text-white' : 'bg-slate-100 text-slate-600')}><meta.icon size={18} aria-hidden="true"/></span>}
                          <span className="min-w-0">
                            <span className={cx('block text-[15px] font-medium leading-tight', isActive ? 'text-[var(--brand-primary)]' : 'text-slate-800')}>{mobileLabels[to] ?? label}</span>
                            {meta && <span className="mt-0.5 block text-xs text-slate-500">{meta.hint}</span>}
                          </span>
                        </>}
                      </NavLink>
                    </li>;
                  })}
                </ul>
              </details>)}
            </div>
          </nav>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <NavLink to="/login" onClick={navigateFromMenu} className="flex items-center justify-center rounded-2xl border border-slate-200 px-4 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[.98]">Log in</NavLink>
            <Link to="/book" onClick={navigateFromMenu} className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--brand-primary)] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] active:scale-[.98]">Book a session<ArrowRight size={16} aria-hidden="true"/></Link>
          </div>
        </div>
      </div>
    </dialog>
  </header>;
}
