//src\components\Header.tsx

import {useEffect, useRef, useState, type MouseEvent, type KeyboardEvent as MenuKeyEvent} from 'react';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {ChevronDown, Menu, X} from 'lucide-react';
import {brand} from '../brand';
import BrandLogo from './BrandLogo';
import './navigation.css';

const groups = [
  {label:'Services', links:[['/software','Software development'],['/marketing','Digital marketing'],['/speaking','Speaking & workshops'],['/courses','Courses'],['/digital-products','Digital products']]},
  {label:'Insights', links:[['/blog','Blog'],['/events','Events'],['/community','Community'],['/dashboard','My dashboard']]},
];
const mobileSections = [
  {label:'Explore', links:[['/','Home'],['/about','About me'],['/profile','Profile'],['/shop','Shop'],['/contact','Contact']]},
  ...groups,
];
const mobileLabels: Record<string, string> = {
  '/software':'Software development', '/marketing':'Marketing', '/speaking':'Speaking',
};

export default function Header({inverse=false}: {inverse?: boolean}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string|null>(null);
  const [mobileSection, setMobileSection] = useState('Explore');
  const location = useLocation();
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(true);
  const locationKey = useRef(location.key);
  locationKey.current = location.key;
  const selectedSection = mobileSections.find(section => section.label === mobileSection) ?? mobileSections[0];

  useEffect(() => {setOpen(false); setExpanded(null);}, [location]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (open || event.key !== 'Escape' || !expanded) return;
      root.current?.querySelector<HTMLButtonElement>(`[data-group="${expanded}"]`)?.focus();
      setExpanded(null);
    };
    const onPointer = (event: PointerEvent) => {
      if (!open && !root.current?.contains(event.target as Node)) setExpanded(null);
    };
    const media = window.matchMedia('(min-width: 1100px)');
    const onResize = () => {setOpen(false); setExpanded(null);};
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    media.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      media.removeEventListener('change', onResize);
    };
  }, [open, expanded]);

  useEffect(() => {
    const modal = dialog.current;
    if (!open || !modal) return;
    const body = document.body;
    const html = document.documentElement;
    const scroll = {x: window.scrollX, y: window.scrollY};
    const openedLocation = locationKey.current;
    const previousBody = {
      position:body.style.position, top:body.style.top, left:body.style.left,
      right:body.style.right, width:body.style.width, overflow:body.style.overflow,
      paddingRight:body.style.paddingRight,
    };
    const previousOverflow = html.style.overflow;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    const paddingRight = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    restoreFocus.current = true;
    modal.showModal();
    Object.assign(body.style, {
      position:'fixed', top:`-${scroll.y}px`, left:`-${scroll.x}px`, right:'0',
      width:'100%', overflow:'hidden', paddingRight:`${paddingRight + scrollbarWidth}px`,
    });
    html.style.overflow = 'hidden';
    closeButton.current?.focus({preventScroll:true});

    return () => {
      if (modal.open) modal.close();
      Object.assign(body.style, previousBody);
      html.style.overflow = previousOverflow;
      const navigated = !restoreFocus.current || locationKey.current !== openedLocation;
      window.scrollTo({left:navigated ? 0 : scroll.x, top:navigated ? 0 : scroll.y, behavior:'instant'});
      if (navigated) document.getElementById('main-content')?.focus({preventScroll:true});
      else if (toggle.current?.getClientRects().length) toggle.current.focus({preventScroll:true});
      else root.current?.querySelector<HTMLAnchorElement>('.site-brand')?.focus({preventScroll:true});
    };
  }, [open]);

  function openMenu() {
    const currentGroup = groups.find(group => group.links.some(([path]) => location.pathname === path || location.pathname.startsWith(path + '/')));
    setMobileSection(currentGroup?.label ?? 'Explore');
    setExpanded(null);
    setOpen(true);
  }

  function navigateFromMenu(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    restoreFocus.current = false;
    setOpen(false);
  }

  function containMenuFocus(event: MenuKeyEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
      .filter(element => element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return <header ref={root} className="site-header" onBlur={event => {
    if (!open && !event.currentTarget.contains(event.relatedTarget as Node)) setExpanded(null);
  }}>
    <a className="skip-navigation" href="#main-content" onClick={event => {
      event.preventDefault();
      document.getElementById('main-content')?.focus();
      document.getElementById('main-content')?.scrollIntoView({block:'start'});
    }}>Skip to content</a>
    <div className="site-header-inner">
      <Link to="/" className="site-brand" aria-label={`${brand.fullName} home`}><BrandLogo variant={inverse ? 'inverse' : 'default'}/></Link>
      <button ref={toggle} className="navigation-toggle" type="button" aria-expanded={open} aria-controls="mobile-navigation-modal" aria-haspopup="dialog" aria-label="Open navigation" onClick={openMenu}><Menu size={23}/></button>
      <div id="site-navigation" className="site-navigation">
        <nav className="site-nav-links" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink><NavLink to="/about">About</NavLink><NavLink to="/profile">Profile</NavLink><NavLink to="/shop">Shop</NavLink>
          {groups.map(group => {
            const isExpanded = expanded === group.label;
            const active = group.links.some(([path]) => location.pathname === path || location.pathname.startsWith(path + '/'));
            return <div key={group.label} className="navigation-group"><button type="button" data-group={group.label} className={active ? 'is-active' : ''} aria-expanded={isExpanded} aria-controls={'navigation-' + group.label.toLowerCase()} onClick={() => setExpanded(isExpanded ? null : group.label)}>{group.label}<ChevronDown size={14} className={isExpanded ? 'is-rotated' : ''}/></button><div hidden={!isExpanded} id={'navigation-' + group.label.toLowerCase()} className="navigation-dropdown">{group.links.map(([to,label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</div></div>;
          })}
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="navigation-actions"><NavLink to="/login" className="navigation-login">Log in</NavLink><Link to="/book" className="navigation-book">Book a session</Link></div>
      </div>
    </div>

    <dialog ref={dialog} id="mobile-navigation-modal" className="mobile-navigation-dialog" aria-labelledby="mobile-navigation-title" aria-modal="true" onKeyDown={containMenuFocus} onCancel={event => {event.preventDefault(); setOpen(false);}} onClose={event => {if (!event.currentTarget.open) setOpen(false);}} onClick={event => {if (event.target === event.currentTarget) setOpen(false);}}>
      <div className="mobile-menu-panel">
        <div className="mobile-menu-heading"><div><p>{brand.name}</p><h2 id="mobile-navigation-title">Explore the site</h2></div><button ref={closeButton} type="button" className="mobile-menu-close" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={22}/></button></div>
        <div className="mobile-menu-sections" role="group" aria-label="Navigation sections">{mobileSections.map(section => <button key={section.label} type="button" aria-pressed={mobileSection === section.label} aria-controls="mobile-menu-links" onClick={() => setMobileSection(section.label)}>{section.label}</button>)}</div>
        <nav id="mobile-menu-links" className="mobile-menu-links" aria-label={`${selectedSection.label} navigation`}>{selectedSection.links.map(([to,label]) => <NavLink key={to} to={to} end={to === '/'} onClick={navigateFromMenu}>{mobileLabels[to] ?? label}</NavLink>)}</nav>
        <div className="mobile-menu-actions"><NavLink to="/login" onClick={navigateFromMenu}>Log in</NavLink><Link to="/book" className="mobile-menu-book" onClick={navigateFromMenu}>Book a session</Link></div>
      </div>
    </dialog>
  </header>;
}
