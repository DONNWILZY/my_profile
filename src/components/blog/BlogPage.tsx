//src\components\BlogPage.tsx

import {useMemo, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {posts, readTime, sectionId, type BlogPost} from '../../blogData';
import PostCover from './PostCover';

type Subscribe = (email: string) => Promise<void> | void;

/* TODO: replace the '#' links with your real profiles. */
const socials = [
  {name: 'Facebook', href: '#', path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z'},
  {name: 'LinkedIn', href: '#', path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z'},
  {name: 'X', href: '#', path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'},
  {name: 'YouTube', href: '#', path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'},
];

const indexOf = (post: BlogPost) => posts.indexOf(post);
const numberOf = (post: BlogPost) => posts.length - indexOf(post);

/* ---------- small pieces ---------- */

function CategoryIcon({index, className = 'h-3 w-3'}: {index: number; className?: string}) {
  const shapes = [
    <circle cx="6" cy="6" r="5"/>,
    <rect x="1" y="1" width="10" height="10" rx="2.5"/>,
    <rect x="2" y="2" width="8" height="8" rx="1.5" transform="rotate(45 6 6)"/>,
    <path d="M6 1l5 9H1z"/>,
  ];
  return <svg viewBox="0 0 12 12" className={`${className} fill-current`} aria-hidden="true">{shapes[index % shapes.length]}</svg>;
}

function Icon({d, className = 'h-4 w-4'}: {d: string; className?: string}) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
}

const LEFT = 'M15 6l-6 6 6 6';
const RIGHT = 'M9 6l6 6-6 6';
const ARROW = 'M5 12h14M13 6l6 6-6 6';

function RoundButton({label, onClick, dark = false, children}: {label: string; onClick: () => void; dark?: boolean; children: ReactNode}) {
  return <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
      dark
        ? 'border-white/15 bg-white/5 text-white/70 hover:bg-white/15'
        : 'border-slate-200 bg-white text-slate-600 hover:border-royal hover:text-royal'
    }`}
  >{children}</button>;
}

function CategoryLabel({post, dark = false}: {post: BlogPost; dark?: boolean}) {
  const index = Math.max(0, categoryNames.indexOf(post.category));
  return <p className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-[var(--brand-accent)]' : 'text-royal'}`}>
    <CategoryIcon index={index} className="h-2.5 w-2.5"/>{post.category}
  </p>;
}

function Meta({post, dark = false}: {post: BlogPost; dark?: boolean}) {
  return <p className={`text-[11px] ${dark ? 'text-white/50' : 'text-slate-500'}`}>{post.date} · {readTime(post)} min read</p>;
}

function PostCard({post, dark = false}: {post: BlogPost; dark?: boolean}) {
  return <Link to={`/blog/${post.slug}`} className="group block">
    <PostCover post={post} index={indexOf(post)} className="aspect-[16/11] rounded-xl"/>
    <div className="mt-4"><CategoryLabel post={post} dark={dark}/></div>
    <h3 className="mt-2 font-display text-base font-extrabold leading-snug group-hover:underline">{post.title}</h3>
    <p className={`mt-2 line-clamp-2 text-xs leading-5 ${dark ? 'text-white/60' : 'text-slate-600'}`}>{post.excerpt}</p>
    <div className="mt-3"><Meta post={post} dark={dark}/></div>
  </Link>;
}

function NewsletterForm({variant, onSubscribe}: {variant: 'pill' | 'bar'; onSubscribe?: Subscribe}) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error' | 'unavailable'>('idle');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!onSubscribe) { setStatus('unavailable'); return; }
    setStatus('sending');
    try {
      await onSubscribe(email);
      setEmail('');
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };

  const messages = {
    done: 'Thanks, you’re subscribed.',
    error: 'Something went wrong. Please try again.',
    unavailable: 'Sign-up isn’t connected yet.',
  } as const;

  return <form onSubmit={submit} className="w-full">
    {variant === 'pill'
      ? <div className="flex items-center rounded-full border border-white/10 bg-white/5 p-1.5 pl-5">
        <input
          type="email" required value={email} onChange={e => setEmail(e.target.value)}
          aria-label="Email address" placeholder="Your email..."
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
        />
        <button type="submit" aria-label="Subscribe" disabled={status === 'sending'} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white hover:text-[var(--brand-navy)]">
          <Icon d={ARROW} className="h-3.5 w-3.5"/>
        </button>
      </div>
      : <div className="flex items-center rounded-full bg-white p-1.5 pl-5 shadow-sm">
        <input
          type="email" required value={email} onChange={e => setEmail(e.target.value)}
          aria-label="Email address" placeholder="Your email..."
          className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
        />
        <button type="submit" disabled={status === 'sending'} className="rounded-full bg-royal px-5 py-2 text-xs font-semibold text-white transition hover:opacity-90">Subscribe</button>
      </div>}
    {status in messages && <p role="status" className={`mt-2 text-xs ${variant === 'pill' ? 'text-white/70' : 'text-slate-600'}`}>{messages[status as keyof typeof messages]}</p>}
  </form>;
}

/* ---------- derived data ---------- */

const categoryMap = new Map<string, BlogPost[]>();
posts.forEach(p => categoryMap.set(p.category, [...(categoryMap.get(p.category) ?? []), p]));
const categoryNames = Array.from(categoryMap.keys());

const goToCategory = (name: string) =>
  document.getElementById(`category-${sectionId(name)}`)?.scrollIntoView({behavior: 'smooth', block: 'start'});

/* ---------- light-area sections ---------- */

function CategorySection({name, items}: {name: string; items: BlogPost[]}) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, 3);
  return <section id={`category-${sectionId(name)}`} className="scroll-mt-24">
    <div className="mb-6 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2.5 font-display text-lg font-extrabold text-royal">
        <CategoryIcon index={categoryNames.indexOf(name)} className="h-4 w-4"/>
        <span className="text-[var(--brand-ink)]">{name}</span>
      </h2>
      {items.length > 3 && <button
        type="button" onClick={() => setOpen(v => !v)}
        className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold transition hover:border-royal hover:text-royal"
      >{open ? 'Show less' : 'Read all'}</button>}
    </div>
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map(post => <PostCard key={post.slug} post={post}/>)}
    </div>
  </section>;
}

function FounderNotes() {
  const updates = posts.slice(0, 4);
  return <section className="grid gap-10 rounded-3xl bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-[.9fr_1.4fr]">
    <div>
      <div className="flex -space-x-2" aria-hidden="true">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-royal text-[11px] font-bold text-white">GE</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[var(--brand-navy)] text-[11px] font-bold text-white">GX</span>
      </div>
      <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight">Founder notes</h2>
      <p className="mt-3 max-w-xs text-xs leading-5 text-slate-600">
        Fresh thinking from the work of building products and growing brands. New notes appear here as they’re published.
      </p>
      <Link to="/blog/software-meets-growth" className="mt-6 inline-block rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold transition hover:border-royal hover:text-royal">View all</Link>
    </div>
    <ol>
      {updates.map(post => <li key={post.slug} className="grid grid-cols-[64px_16px_1fr] items-stretch gap-x-3">
        <div className="flex flex-col items-end justify-center py-3 text-right">
          <p className="font-display text-xl font-extrabold text-slate-400">#{numberOf(post)}</p>
          <p className="text-[10px] leading-4 text-slate-500">{post.date}</p>
        </div>
        <div className="relative" aria-hidden="true">
          <span className="absolute inset-y-0 left-1/2 w-px bg-slate-200"/>
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400"/>
        </div>
        <Link to={`/blog/${post.slug}`} className="group flex items-center gap-4 py-3">
          <PostCover post={post} index={indexOf(post)} className="h-14 w-20 shrink-0 rounded-lg"/>
          <div>
            <CategoryLabel post={post}/>
            <h3 className="mt-1 text-sm font-semibold leading-snug group-hover:underline">{post.title}</h3>
            <p className="mt-1 text-[11px] text-slate-500">{readTime(post)} min read</p>
          </div>
        </Link>
      </li>)}
    </ol>
  </section>;
}

/* ---------- page ---------- */

export default function BlogPage({onSubscribe}: {onSubscribe?: Subscribe}) {
  const categories = useMemo(() => Array.from(categoryMap, ([name, items]) => ({name, items})), []);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);

  const featured = posts[0];
  const latest = posts.slice(1, 5);
  const gridPosts = posts.slice(5);
  const cells: (BlogPost | 'promo')[] = [...gridPosts];
  cells.splice(Math.min(4, cells.length), 0, 'promo');

  const slides = posts.slice(0, 4);
  const current = slides[slide];
  const step = (dir: number) => setSlide(s => (s + dir + slides.length) % slides.length);
  const scrollChips = (dir: number) => chipsRef.current?.scrollBy({left: dir * 260, behavior: 'smooth'});

  const cellClass = 'py-6 lg:px-5 lg:[&:nth-child(3n+1)]:pl-0 lg:[&:nth-child(3n)]:pr-0 lg:[&:not(:nth-child(3n+1))]:border-l lg:border-white/10';

  return <div className="bg-[var(--brand-surface)]">
    {/* ===== Dark area ===== */}
    <section className="rounded-b-[2rem] bg-[var(--brand-navy)] text-white">
      <div className="mx-auto max-w-5xl px-5">
        {/* Title */}
        <div className="mx-auto max-w-lg pb-12 pt-16 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--brand-accent)]">Blog articles</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl">Ideas worth sharing.</h1>
          <p className="mt-5 text-xs leading-6 text-white/60">
            Writing about software, technology, marketing, careers and the work of building meaningful digital experiences.
          </p>
        </div>

        {/* Category chips with arrows */}
        <div className="flex items-center gap-3">
          <RoundButton label="Scroll categories left" dark onClick={() => scrollChips(-1)}><Icon d={LEFT} className="h-3.5 w-3.5"/></RoundButton>
          <div ref={chipsRef} className="flex flex-1 gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map(({name, items}, i) => <button
              key={name} type="button" onClick={() => goToCategory(name)}
              className="shrink-0 rounded-xl bg-white/5 px-4 py-2.5 text-left transition hover:bg-white/10"
            >
              <span className="flex items-center gap-2 text-xs font-semibold"><CategoryIcon index={i} className="h-2.5 w-2.5 text-[var(--brand-accent)]"/>{name}</span>
              <span className="mt-0.5 block text-[10px] text-white/50">{items.length} {items.length === 1 ? 'article' : 'articles'}</span>
            </button>)}
          </div>
          <RoundButton label="Scroll categories right" dark onClick={() => scrollChips(1)}><Icon d={RIGHT} className="h-3.5 w-3.5"/></RoundButton>
        </div>

        {/* Featured + latest list */}
        <div className="mt-8 grid gap-8 border-t border-white/10 pt-8 lg:grid-cols-[1.35fr_1fr]">
          <Link to={`/blog/${featured.slug}`} className="group block lg:pr-4">
            <PostCover post={featured} index={0} className="aspect-[16/10] rounded-2xl">
              <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2 py-1 text-xs font-bold text-[var(--brand-navy)]">#{numberOf(featured)}</span>
            </PostCover>
            <div className="mt-5"><CategoryLabel post={featured} dark/></div>
            <h2 className="mt-2 font-display text-xl font-extrabold leading-snug group-hover:underline sm:text-2xl">{featured.title}</h2>
            <p className="mt-3 max-w-md text-xs leading-5 text-white/60">{featured.excerpt}</p>
            <div className="mt-4"><Meta post={featured} dark/></div>
          </Link>

          <ul className="flex flex-col justify-between gap-5 lg:border-l lg:border-white/10 lg:pl-8">
            {latest.map(post => <li key={post.slug}>
              <Link to={`/blog/${post.slug}`} className="group flex items-center gap-4">
                <PostCover post={post} index={indexOf(post)} className="h-[72px] w-24 shrink-0 rounded-lg"/>
                <div>
                  <CategoryLabel post={post} dark/>
                  <h3 className="mt-1 text-sm font-semibold leading-snug group-hover:underline">{post.title}</h3>
                  <div className="mt-1.5"><Meta post={post} dark/></div>
                </div>
              </Link>
            </li>)}
          </ul>
        </div>

        {/* Article grid with column dividers and a call-to-action tile */}
        <div className="mt-8 grid border-t border-white/10 pt-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-6 lg:gap-x-0">
          {cells.map(cell => cell === 'promo'
            ? <div key="promo" className={cellClass}>
              <div
                className="flex h-full min-h-[300px] flex-col items-center justify-end rounded-2xl p-6 text-center"
                style={{background: 'radial-gradient(circle at 50% 25%, rgb(var(--brand-accent-rgb) / .35), transparent 55%), linear-gradient(160deg, rgb(var(--brand-primary-rgb) / .6), rgb(var(--brand-navy-rgb)))'}}
              >
                <h3 className="font-display text-xl font-extrabold leading-tight">Have a product in mind?</h3>
                <Link to="/contact" className="mt-4 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[var(--brand-navy)] transition hover:bg-[var(--brand-accent)]">Start a conversation</Link>
              </div>
            </div>
            : <div key={cell.slug} className={cellClass}><PostCard post={cell} dark/></div>)}
        </div>

        {/* Newsletter + follow */}
        <div className="mt-8 grid border-t border-white/10 md:grid-cols-2 md:divide-x md:divide-white/10">
          <div className="mx-auto flex w-full max-w-xs flex-col items-center py-12 text-center md:px-6">
            <h2 className="font-display text-lg font-extrabold leading-snug">Join our newsletter<br/>and be the first to hear it!</h2>
            <div className="mt-5 w-full"><NewsletterForm variant="pill" onSubscribe={onSubscribe}/></div>
          </div>
          <div className="flex flex-col items-center py-12 text-center">
            <h2 className="font-display text-lg font-extrabold leading-snug">Follow us for more<br/>insights and tips!</h2>
            <div className="mt-5 flex gap-3">
              {socials.map(s => <a
                key={s.name} href={s.href} aria-label={s.name} target="_blank" rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-[var(--brand-navy)]"
              ><svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true"><path d={s.path}/></svg></a>)}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* ===== Light area ===== */}
    <div className="mx-auto max-w-5xl space-y-16 px-5 py-14">
      {/* Featured slider */}
      <section aria-roledescription="carousel" aria-label="Featured articles">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold">Featured</h2>
          <div className="flex items-center gap-3">
            <p className="text-sm text-slate-500" aria-live="polite"><span className="font-semibold text-[var(--brand-ink)]">{slide + 1}</span>/{slides.length}</p>
            <RoundButton label="Previous featured article" onClick={() => step(-1)}><Icon d={LEFT} className="h-3.5 w-3.5"/></RoundButton>
            <RoundButton label="Next featured article" onClick={() => step(1)}><Icon d={RIGHT} className="h-3.5 w-3.5"/></RoundButton>
          </div>
        </div>
        <PostCover post={current} index={indexOf(current)} className="min-h-[340px] rounded-3xl sm:aspect-[16/8]">
          <div aria-hidden="true" className="absolute inset-0" style={{background: 'linear-gradient(to top, rgb(var(--brand-navy-rgb) / .92), transparent 70%)'}}/>
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 text-white sm:p-8">
            <div className="max-w-xl">
              <CategoryLabel post={current} dark/>
              <h3 className="mt-2 font-display text-xl font-extrabold leading-snug sm:text-2xl">{current.title}</h3>
              <p className="mt-2 text-xs leading-5 text-white/70">{current.excerpt}</p>
              <div className="mt-3"><Meta post={current} dark/></div>
            </div>
            <Link to={`/blog/${current.slug}`} className="rounded-full border border-white/30 bg-[var(--brand-navy)]/80 px-5 py-2 text-xs font-semibold transition hover:bg-white hover:text-[var(--brand-navy)]">Read article</Link>
          </div>
        </PostCover>
      </section>

      {/* First category, then founder notes, then the remaining categories */}
      {categories.slice(0, 1).map(c => <CategorySection key={c.name} {...c}/>)}
      <FounderNotes/>
      {categories.slice(1).map(c => <CategorySection key={c.name} {...c}/>)}
    </div>

    {/* ===== All categories + newsletter ===== */}
    <section className="rounded-t-[2rem] bg-white">
      <div className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="font-display text-lg font-extrabold">All categories</h2>
        <div className="mt-5 flex flex-wrap gap-3 border-b border-[var(--brand-border)] pb-8">
          {categories.map(({name, items}, i) => <button
            key={name} type="button" onClick={() => goToCategory(name)}
            className="rounded-xl bg-[var(--brand-surface)] px-4 py-2.5 text-left transition hover:bg-[var(--brand-tint)]"
          >
            <span className="flex items-center gap-2 text-xs font-semibold"><CategoryIcon index={i} className="h-2.5 w-2.5 text-royal"/>{name}</span>
            <span className="mt-0.5 block text-[10px] text-slate-500">{items.length} {items.length === 1 ? 'article' : 'articles'}</span>
          </button>)}
        </div>

        <div className="mx-auto mt-10 grid max-w-3xl items-center gap-8 rounded-3xl bg-[var(--brand-surface)] p-8 sm:p-10 md:grid-cols-2">
          <h2 className="font-display text-2xl font-extrabold leading-tight">Join our newsletter and be the first to hear it!</h2>
          <div>
            <p className="mb-4 text-xs leading-5 text-slate-600">Get monthly news along with inspiring stories delivered straight to your inbox.</p>
            <NewsletterForm variant="bar" onSubscribe={onSubscribe}/>
          </div>
        </div>

        <p className="mt-10 text-center text-sm text-slate-500">
          Editorial drafts shown for layout preview; replace with reviewed, dated articles before publication.
        </p>
      </div>
    </section>
  </div>;
}