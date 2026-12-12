//src\components\BlogPage.tsx

import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {posts, readTime, type BlogPost} from '../blogData';
import PostCover from './PostCover';

const ALL = 'All';

const indexOf = (post: BlogPost) => posts.indexOf(post);

function Meta({post, className = ''}: {post: BlogPost; className?: string}) {
  return <p className={`text-xs ${className}`}>{post.date} · {readTime(post)} min read</p>;
}

export default function BlogPage() {
  const [active, setActive] = useState(ALL);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach(p => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
    return [[ALL, posts.length] as const, ...counts.entries()];
  }, []);

  const filtered = active === ALL ? posts : posts.filter(p => p.category === active);
  const [featured, ...rest] = filtered;
  const sideList = rest.slice(0, 4);

  return <div className="bg-[var(--brand-surface)]">
    {/* Dark hero: title, category chips, featured story */}
    <section className="bg-[var(--brand-navy)] text-white">
      <div className="container-wide pb-16 pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-wide text-[var(--brand-accent)]">Blog &amp; perspectives</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl lg:text-6xl">Ideas worth sharing.</h1>
          <p className="mt-5 text-sm leading-7 text-white/70">
            Writing about software, technology, marketing, careers and the work of building meaningful digital experiences.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter articles by category"
          className="mt-12 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:justify-center"
        >
          {categories.map(([name, count]) => {
            const selected = name === active;
            return <button
              key={name}
              role="tab"
              aria-selected={selected}
              onClick={() => setActive(name)}
              className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${
                selected
                  ? 'border-white bg-white text-[var(--brand-navy)]'
                  : 'border-white/10 bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <span className="block text-sm font-semibold">{name}</span>
              <span className={`block text-[11px] ${selected ? 'text-slate-500' : 'text-white/50'}`}>
                {count} {count === 1 ? 'article' : 'articles'}
              </span>
            </button>;
          })}
        </div>

        {featured && <div className={`mt-12 grid gap-10 ${sideList.length ? 'lg:grid-cols-[1.15fr_1fr]' : ''}`}>
          <Link to={`/blog/${featured.slug}`} className="group block">
            <PostCover post={featured} index={indexOf(featured)} className="aspect-[16/10] rounded-3xl">
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[var(--brand-navy)]">
                Featured
              </span>
            </PostCover>
            <p className="mt-5 text-xs font-bold text-[var(--brand-accent)]">{featured.category}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight group-hover:underline sm:text-3xl">
              {featured.title}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-white/70">{featured.excerpt}</p>
            <Meta post={featured} className="mt-4 text-white/50"/>
          </Link>

          {sideList.length > 0 && <ul className="divide-y divide-white/10 border-white/10 lg:border-l lg:pl-10">
            {sideList.map(post => <li key={post.slug} className="py-5 first:pt-0 last:pb-0">
              <Link to={`/blog/${post.slug}`} className="group flex items-center gap-4">
                <PostCover post={post} index={indexOf(post)} className="h-20 w-28 shrink-0 rounded-xl"/>
                <div>
                  <p className="text-[11px] font-bold text-[var(--brand-accent)]">{post.category}</p>
                  <h3 className="mt-1 text-sm font-semibold leading-snug group-hover:underline">{post.title}</h3>
                  <Meta post={post} className="mt-2 text-white/50"/>
                </div>
              </Link>
            </li>)}
          </ul>}
        </div>}
      </div>
    </section>

    {/* Article grid */}
    <section className="container-wide py-16">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-extrabold">
          {active === ALL ? 'All articles' : active}
        </h2>
        {active !== ALL && <button onClick={() => setActive(ALL)} className="btn-light !px-4 !py-2 text-sm">Show all</button>}
      </div>

      <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map(post => <article key={post.slug} className="group">
          <Link to={`/blog/${post.slug}`} className="block">
            <PostCover post={post} index={indexOf(post)} className="aspect-[4/3] rounded-2xl transition duration-300 group-hover:shadow-soft"/>
            <p className="mt-4 text-[11px] font-bold text-royal">{post.category}</p>
            <h3 className="mt-2 font-display text-lg font-extrabold leading-snug group-hover:underline">{post.title}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{post.excerpt}</p>
            <Meta post={post} className="mt-3 text-slate-500"/>
          </Link>
        </article>)}

        {/* Call-to-action tile, in the grid like the reference's quiz tile */}
        <aside className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl bg-[var(--brand-navy)] p-8 text-center text-white">
          <h3 className="font-display text-2xl font-extrabold leading-tight">Have a product in mind?</h3>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/70">
            Let’s turn your idea into a platform people can actually use.
          </p>
          <Link to="/contact" className="btn-primary mt-6 !bg-white !text-[var(--brand-navy)]">Start a conversation</Link>
        </aside>
      </div>

      <p className="mt-10 text-sm text-slate-500">
        Editorial drafts shown for layout preview; replace with reviewed, dated articles before publication.
      </p>
    </section>
  </div>;
}