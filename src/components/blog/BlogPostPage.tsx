//src\components\BlogPostPage.tsx

import {useEffect, useMemo, useState} from 'react';
import {Link, useParams} from 'react-router-dom';
import {getSections, posts, readTime, sectionId} from '../../blogData';
import PlatformSaveButton from '../../dashboard/PlatformSaveButton';
import PostCover from './PostCover';

const shareIcons = {
  facebook: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z',
};

export default function BlogPostPage() {
  const {slug} = useParams();
  const post = posts.find(item => item.slug === slug);
  const sections = useMemo(() => (post ? getSections(post) : []), [post]);
  const [activeId, setActiveId] = useState('');

  // Highlight the section currently in view in the "In this article" list.
  useEffect(() => {
    if (!sections.length) return;
    setActiveId(sectionId(sections[0].heading));
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.find(e => e.isIntersecting);
        if (visible) setActiveId(visible.target.id);
      },
      {rootMargin: '-15% 0px -70% 0px'},
    );
    sections.forEach(s => {
      const el = document.getElementById(sectionId(s.heading));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  if (!post) {
    return <div className="container-wide py-32 text-center">
      <h1 className="display text-6xl">Page not found.</h1>
      <p className="my-7 text-slate-600">That route doesn’t exist.</p>
      <Link to="/" className="btn-primary">Back home</Link>
    </div>;
  }

  const index = posts.indexOf(post);
  const related = posts.filter(p => p.slug !== post.slug).slice(0, 2);
  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareLinks = [
    {name: 'Facebook', path: shareIcons.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`},
    {name: 'X', path: shareIcons.x, href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(post.title)}`},
    {name: 'LinkedIn', path: shareIcons.linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`},
  ];

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});

  return <div className="bg-[var(--brand-surface)]">
    <div className="container-wide py-10 sm:py-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-royal">Home</Link>
        <span aria-hidden="true">&gt;</span>
        <Link to="/blog" className="hover:text-royal">Blog</Link>
        <span aria-hidden="true">&gt;</span>
        <span>{post.category}</span>
        <span aria-hidden="true">&gt;</span>
        <span className="rounded-md bg-[var(--brand-tint)] px-2 py-0.5 font-semibold text-royal" aria-current="page">You are here</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
        {/* Main column */}
        <article>
          <PostCover post={post} index={index} className="min-h-[300px] rounded-2xl sm:min-h-[360px]">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{background: 'linear-gradient(to top, rgb(var(--brand-navy-rgb) / .9), transparent 65%)'}}
            />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
              <span className="inline-block rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-royal">{post.category}</span>
              <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-4xl">{post.title}</h1>
              <p className="mt-3 text-xs text-white/70">{post.date} · {readTime(post)} min read</p>
            </div>
          </PostCover>

          <p className="prose-copy mt-10 text-lg">{post.excerpt}</p>

          <div className="mt-10 space-y-10">
            {sections.map(section => <section key={section.heading} id={sectionId(section.heading)} className="scroll-mt-28">
              <h2 className="font-display text-2xl font-extrabold">{section.heading}</h2>
              <div className="mt-4 space-y-5">
                {section.paragraphs.map((text, i) => <p key={i} className="prose-copy">{text}</p>)}
              </div>
            </section>)}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--brand-border)] pt-6">
            <PlatformSaveButton kind="article" id={post.slug}/>
            <Link to="/blog" className="text-sm font-bold text-royal">All articles</Link>
          </div>
          <p className="mt-6 text-sm text-slate-500">Draft content — awaiting editorial review and publication.</p>
        </article>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-royal p-5 text-white">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/15 font-display text-lg font-extrabold">GE</div>
            <p className="mt-4 font-display text-lg font-extrabold">Godswill Okon Effiong</p>
            <p className="text-xs font-semibold text-white/80">Software developer and founder of GleegX</p>
            <p className="mt-3 text-xs leading-5 text-white/70">
              I build web and mobile platforms and help brands grow with them. I write about what works.
            </p>
            <Link to="/about" className="mt-4 inline-block text-xs font-bold underline underline-offset-4">More about me</Link>
          </div>

          <div className="rounded-2xl bg-[var(--brand-navy)] p-5 text-white">
            <p className="text-sm font-semibold">Share with your community</p>
            <div className="mt-3 flex gap-3">
              {shareLinks.map(link => <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share on ${link.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 transition hover:bg-white hover:text-[var(--brand-navy)]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d={link.path}/></svg>
              </a>)}
            </div>
          </div>

          <nav aria-label="In this article" className="hidden px-1 lg:block">
            <p className="text-sm font-semibold">In this article</p>
            <ul className="mt-3 border-l border-[var(--brand-border)]">
              {sections.map(section => {
                const id = sectionId(section.heading);
                const selected = id === activeId;
                return <li key={id}>
                  <button
                    onClick={() => scrollTo(id)}
                    aria-current={selected ? 'true' : undefined}
                    className={`-ml-px block w-full border-l-2 py-2 pl-4 text-left text-xs leading-5 transition ${
                      selected
                        ? 'border-royal bg-[var(--brand-tint)] font-semibold text-royal'
                        : 'border-transparent text-slate-600 hover:text-royal'
                    }`}
                  >{section.heading}</button>
                </li>;
              })}
            </ul>
          </nav>
        </aside>
      </div>

      {/* Keep reading */}
      {related.length > 0 && <section className="mt-20 border-t border-[var(--brand-border)] pt-12">
        <h2 className="font-display text-2xl font-extrabold">Keep reading</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          {related.map(item => <Link key={item.slug} to={`/blog/${item.slug}`} className="group flex items-center gap-5">
            <PostCover post={item} index={posts.indexOf(item)} className="h-24 w-32 shrink-0 rounded-xl"/>
            <div>
              <p className="text-[11px] font-bold text-royal">{item.category}</p>
              <h3 className="mt-1 font-semibold leading-snug group-hover:underline">{item.title}</h3>
              <p className="mt-2 text-xs text-slate-500">{readTime(item)} min read</p>
            </div>
          </Link>)}
        </div>
      </section>}
    </div>
  </div>;
}