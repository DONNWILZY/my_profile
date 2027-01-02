//src\profile\ProfilePage.tsx

import {useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Award, ChevronLeft, ChevronRight, Copy, GraduationCap, Languages, MapPin, Pencil} from 'lucide-react';
import {brand} from '../../brand';
import {posts} from '../../blogData';
import {events} from '../../data';
import {courses, coursePath} from '../../courseCatalog';
import {projectCaseStudies, projectDetailsPath} from '../../projectCatalog';
import {certifications, education, experience, interests, languages, owner, profileLinks, recommendations, skills} from './profileData';
import {ProfileProvider, useProfile} from './ProfileProvider';
import {PreviewSwitcher} from './profileSession';
import ContactModal from './ContactModal';
import Timeline from './Timeline';
import {Avatar, Card, Modal, ReadMore, SectionCard, cx} from './ui';

const fieldCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20';
const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)]';
const btnOutline = 'inline-flex items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--brand-primary)] transition hover:bg-[var(--brand-tint)]';

function EditButton({label, onClick}: {label: string; onClick: () => void}) {
  return <button type="button" aria-label={label} onClick={onClick} className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><Pencil size={17}/></button>;
}

function OwnerHint({section}: {section: string}) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-4 text-xs text-slate-500">
    <strong className="text-slate-700">{section}</strong> is empty, so visitors don’t see it. Add entries in <code className="rounded bg-slate-100 px-1 py-0.5">src/components/profile/profileData.ts</code>.
  </div>;
}

/* ---------- intro ---------- */

function IntroCard({onContact, onEdit, onPosts, postsActive}: {onContact: () => void; onEdit: () => void; onPosts: () => void; postsActive: boolean}) {
  const {viewer, profile, state} = useProfile();
  return <Card className="overflow-hidden">
    <div className="relative h-36 sm:h-52" style={owner.coverImage ? undefined : {background: 'var(--brand-navy)'}}>
      {owner.coverImage && <img src={owner.coverImage} alt="" fetchPriority="high" className="h-full w-full object-cover object-[80%_20%]"/>}
    </div>
    <div className="relative px-5 pb-6 sm:px-8">
      <Avatar name={owner.name} src={owner.avatar} size="lg" className="-mt-14 object-top border-4 border-white bg-white sm:-mt-[4.5rem]"/>
      {viewer?.isOwner && <div className="absolute right-4 top-3 sm:right-6"><EditButton label="Edit intro and about" onClick={onEdit}/></div>}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{owner.name}</h1>
          <p className="mt-1 text-[15px] leading-6 text-slate-700">{profile.headline}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
            {profile.location && <><span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true"/>{profile.location}</span><span aria-hidden="true">·</span></>}
            <button type="button" onClick={onContact} className="font-semibold text-[var(--brand-primary)] hover:underline">Contact info</button>
          </p>
          <div className="mt-2 grid gap-1 text-xs">
            {profileLinks.map(link => <div key={link.label} className="flex flex-wrap items-center gap-x-2">
              <span className="text-slate-500">{link.label}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              {link.internal ? <Link to={link.url} className="font-semibold text-[var(--brand-primary)] hover:underline">{link.url}</Link> : <a href={link.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--brand-primary)] hover:underline">{link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}<span className="sr-only"> (opens in a new tab)</span></a>}
            </div>)}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            <a href="#notes" className="font-semibold text-slate-700 hover:text-[var(--brand-primary)] hover:underline">{state.notes.length} {state.notes.length === 1 ? 'note' : 'notes'}</a> · {posts.length} articles · {events.length} events
          </p>
        </div>
        <a href={owner.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 rounded-lg p-1 text-xs font-semibold text-slate-700 hover:text-[var(--brand-primary)]">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-md bg-[var(--brand-navy)] text-sm font-bold text-white">{owner.company.charAt(0)}</span>{owner.company}
        </a>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={onContact} aria-label="Message Godswill Okon Effiong" className={btnOutline}>Message</button>
        <button type="button" onClick={onPosts} aria-pressed={postsActive} aria-label={postsActive ? 'Return to profile information' : 'Show posts'} className={`${btnPrimary} ${postsActive ? 'bg-[var(--brand-navy)]' : ''}`}>Posts</button>
        <Link to="/book" className={btnOutline}>Book a call</Link>
      </div>
    </div>
  </Card>;
}

function EditIntroModal({open, onClose}: {open: boolean; onClose: () => void}) {
  const {profile, saveIntro} = useProfile();
  const [headline, setHeadline] = useState(profile.headline);
  const [location, setLocation] = useState(profile.location);
  const [about, setAbout] = useState(profile.about);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (headline.trim() && saveIntro({headline, location, about})) onClose();
  };
  return <Modal open={open} onClose={onClose} title="Edit intro">
    <form onSubmit={submit} className="grid gap-4">
      <div><label htmlFor="e-headline" className="mb-1.5 block text-xs font-medium text-slate-600">Headline</label><input id="e-headline" data-autofocus className={fieldCls} value={headline} maxLength={120} onChange={e => setHeadline(e.target.value)}/></div>
      <div><label htmlFor="e-location" className="mb-1.5 block text-xs font-medium text-slate-600">Location (optional)</label><input id="e-location" className={fieldCls} value={location} maxLength={80} onChange={e => setLocation(e.target.value)}/></div>
      <div><label htmlFor="e-about" className="mb-1.5 block text-xs font-medium text-slate-600">About</label><textarea id="e-about" rows={7} className={fieldCls} value={about} maxLength={2000} onChange={e => setAbout(e.target.value)}/></div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button type="submit" className={btnPrimary}>Save</button>
      </div>
    </form>
  </Modal>;
}

/* ---------- sections ---------- */

function Featured() {
  const listRef = useRef<HTMLUListElement>(null);
  const items = useMemo(() => [
    posts[0] && {key: 'a', label: 'Article', title: posts[0].title, text: posts[0].excerpt, href: `/blog/${posts[0].slug}`},
    events[0] && {key: 'e', label: `Event · ${events[0].year}`, title: String(events[0].title), text: String(events[0].description ?? ''), href: '#notes'},
    projectCaseStudies[0] && {key: 'p', label: 'Project', title: projectCaseStudies[0].title, text: projectCaseStudies[0].summary, href: projectDetailsPath(projectCaseStudies[0].discipline, projectCaseStudies[0].slug)},
  ].filter(Boolean) as {key: string; label: string; title: string; text: string; href: string}[], []);
  if (!items.length) return null;
  const scrollFeatured = (direction: -1 | 1) => {
    const list = listRef.current;
    if (list) list.scrollBy({left: direction * Math.max(list.clientWidth * 0.85, 240), behavior: 'smooth'});
  };
  return <SectionCard title="Featured" action={<div className="flex items-center gap-1" aria-label="Scroll featured items">
    <button type="button" onClick={() => scrollFeatured(-1)} aria-label="Scroll featured items left" className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
      <ChevronLeft size={16} aria-hidden="true"/>
    </button>
    <button type="button" onClick={() => scrollFeatured(1)} aria-label="Scroll featured items right" className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
      <ChevronRight size={16} aria-hidden="true"/>
    </button>
  </div>}>
    <ul ref={listRef} className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map(item => <li key={item.key} className="w-[min(78vw,18rem)] shrink-0 snap-start sm:w-64 lg:w-72">
        <a href={item.href} className="group block h-full overflow-hidden rounded-lg border border-slate-200 transition hover:border-[var(--brand-primary)]"
          onClick={event => { if (item.href.startsWith('/')) return; event.preventDefault(); document.getElementById(item.href.slice(1))?.scrollIntoView({behavior: 'smooth'}); }}>
          <div className="h-16" style={{background: 'var(--brand-navy)'}} aria-hidden="true"/>
          <div className="p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">{item.label}</p>
            <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900 group-hover:underline">{item.title}</h3>
            <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.text}</p>
          </div>
        </a>
      </li>)}
    </ul>
  </SectionCard>;
}

function Tile({children}: {children: ReactNode}) {
  return <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[var(--brand-tint)] text-lg font-bold text-[var(--brand-primary)]">{children}</span>;
}

function Entries({title, empty, isOwner, children, count}: {title: string; empty: string; isOwner: boolean; children: ReactNode; count: number}) {
  if (!count) return isOwner ? <OwnerHint section={empty}/> : null;
  return <SectionCard title={title}><ul className="grid gap-5 divide-y divide-slate-100 [&>li:not(:first-child)]:pt-5">{children}</ul></SectionCard>;
}

function ProfileSummary({onSeeMore}: {onSeeMore: () => void}) {
  const leadExperience = experience[0];
  return <SectionCard title="Profile information" action={<button type="button" onClick={onSeeMore} className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">See more</button>}>
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {leadExperience && <div className="flex min-w-0 gap-3">
        <Tile>{leadExperience.company.charAt(0)}</Tile>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">Latest experience</p>
          <h3 className="mt-1 text-sm font-semibold text-slate-900">{leadExperience.title}</h3>
          <p className="text-[13px] text-slate-600">{leadExperience.company}</p>
          {leadExperience.period && <p className="text-xs text-slate-400">{leadExperience.period}</p>}
        </div>
      </div>}
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">Focus areas</p>
        <p className="mt-1 text-sm leading-6 text-slate-700">Software development, digital marketing, and public speaking.</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">{skills.slice(0, 4).map(skill => <li key={skill} className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{skill}</li>)}</ul>
      </div>
    </div>
  </SectionCard>;
}

function ProfileDetails({isOwner}: {isOwner: boolean}) {
  return <div className="grid gap-4">
    <Entries title="Experience" empty="Experience" isOwner={isOwner} count={experience.length}>
      {experience.map(item => <li key={`${item.title}-${item.company}`} className="flex min-w-0 gap-4">
        <Tile>{item.company.charAt(0)}</Tile>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
          <p className="text-[13px] text-slate-600">
            {item.companyUrl ? <a href={item.companyUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brand-primary)] hover:underline">{item.company}</a> : item.company}
            {item.type && ` Â· ${item.type}`}
          </p>
          {(item.period || item.location) && <p className="text-xs text-slate-400">{[item.period, item.location].filter(Boolean).join(' Â· ')}</p>}
          <ReadMore text={item.description} className="mt-2 text-[13px] leading-5 text-slate-600"/>
          {item.skills && <p className="mt-2 text-xs text-slate-500"><strong className="font-semibold text-slate-700">Skills:</strong> {item.skills.join(' Â· ')}</p>}
        </div>
      </li>)}
    </Entries>

    <Entries title="Education" empty="Education" isOwner={isOwner} count={education.length}>
      {education.map(item => <li key={`${item.school}-${item.degree}`} className="flex min-w-0 gap-4">
        <Tile><GraduationCap size={22}/></Tile>
        <div className="min-w-0"><h3 className="text-sm font-semibold text-slate-900">{item.school}</h3><p className="text-[13px] text-slate-600">{[item.degree, item.field].filter(Boolean).join(', ')}</p>
          {item.period && <p className="text-xs text-slate-400">{item.period}</p>}{item.description && <p className="mt-2 text-[13px] text-slate-600">{item.description}</p>}</div>
      </li>)}
    </Entries>

    {projectCaseStudies.length > 0 && <SectionCard title="Projects" action={<Link to="/portfolio" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">See all</Link>}>
      <ul className="grid gap-4 sm:grid-cols-2">{projectCaseStudies.slice(0, 4).map(project => <li key={`${project.discipline}/${project.slug}`}>
        <Link to={projectDetailsPath(project.discipline, project.slug)} className="group block h-full rounded-lg border border-slate-200 p-4 transition hover:border-[var(--brand-primary)]">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">{project.discipline} Â· {project.kind}</p>
          <h3 className="mt-1 text-sm font-semibold text-slate-900 group-hover:underline">{project.title}</h3>
          <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500">{project.summary}</p>
        </Link>
      </li>)}</ul>
    </SectionCard>}

    <Entries title="Licenses & certifications" empty="Licenses & certifications" isOwner={isOwner} count={certifications.length}>
      {certifications.map(item => <li key={item.name} className="flex min-w-0 gap-4"><Tile><Award size={22}/></Tile>
        <div className="min-w-0"><h3 className="text-sm font-semibold text-slate-900">{item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{item.name}</a> : item.name}</h3>
          <p className="text-[13px] text-slate-600">{item.issuer}</p>{item.year && <p className="text-xs text-slate-400">Issued {item.year}</p>}</div></li>)}
    </Entries>

    <SectionCard title="Skills"><ul className="flex flex-wrap gap-2">{skills.map(skill => <li key={skill} className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700">{skill}</li>)}</ul></SectionCard>

    {courses.length > 0 && <SectionCard title="Courses & training" action={<Link to="/courses" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">See all</Link>}>
      <ul className="grid gap-3">{courses.slice(0, 4).map(course => <li key={course.slug}>
        <Link to={coursePath(course)} className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5 transition hover:border-[var(--brand-primary)]">
          <span><span className="block text-sm font-semibold text-slate-900 group-hover:underline">{course.title}</span><span className="text-xs text-slate-500">{course.discipline} Â· {course.level} Â· {course.format === 'cohort' ? 'Cohort' : 'Individual'}</span></span>
          <span className="text-xs font-semibold text-[var(--brand-primary)]">View â†’</span>
        </Link>
      </li>)}</ul>
    </SectionCard>}

    <Entries title="Recommendations" empty="Recommendations" isOwner={isOwner} count={recommendations.length}>
      {recommendations.map(item => <li key={item.name}><p className="text-sm font-semibold text-slate-900">{item.name}</p><p className="text-xs text-slate-500">{item.role}</p><ReadMore text={item.text} className="mt-2 text-[13px] leading-5 text-slate-600"/></li>)}
    </Entries>

    {languages.length > 0 && <SectionCard title="Languages"><ul className="grid gap-3 sm:grid-cols-2">{languages.map(item => <li key={item.name} className="flex items-center gap-3"><Languages size={18} className="text-slate-400" aria-hidden="true"/><span><span className="block text-sm font-semibold text-slate-900">{item.name}</span>{item.level && <span className="text-xs text-slate-500">{item.level}</span>}</span></li>)}</ul></SectionCard>}

    {interests.length > 0 && <SectionCard title="Interests"><ul className="flex flex-wrap gap-2">{interests.map(interest => <li key={interest} className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700">{interest}</li>)}</ul></SectionCard>}
  </div>;
}

function ProfileView() {
  const {viewer, profile} = useProfile();
  const isOwner = Boolean(viewer?.isOwner);
  const [contactOpen, setContactOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [postsOnly, setPostsOnly] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const previous = document.title;
    document.title = `${owner.name} | ${profile.headline}`;
    return () => { document.title = previous; };
  }, [profile.headline]);

  useEffect(() => {
    if (postsOnly) window.requestAnimationFrame(() => document.getElementById('posts')?.scrollIntoView({behavior: 'smooth', block: 'start'}));
  }, [postsOnly]);

  const profileUrl = `${window.location.origin}/profile`;
  const githubUrl = brand.socials.find(social => social.name === 'GitHub')?.url ?? 'https://github.com/DONNWILZY';
  const schema = {'@context': 'https://schema.org', '@type': 'Person', name: owner.name, jobTitle: profile.headline, url: profileUrl, sameAs: [owner.website]};
  const copyUrl = async () => {
    try { await navigator.clipboard.writeText(githubUrl); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ }
  };

  return <div className="bg-[var(--brand-surface)]">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema)}}/>
    <div className={cx('mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:py-8', !postsOnly && 'lg:grid-cols-[minmax(0,1fr)_320px]')}>
      <main className="grid min-w-0 grid-cols-1 content-start gap-4">
        <IntroCard onContact={() => setContactOpen(true)} onEdit={() => setEditOpen(true)} onPosts={() => setPostsOnly(value => !value)} postsActive={postsOnly}/>

        {!postsOnly && <>
          <SectionCard title="About" action={isOwner ? <EditButton label="Edit about" onClick={() => setEditOpen(true)}/> : undefined}>
            <ReadMore text={profile.about} limit={360} className="text-sm leading-6 text-slate-700"/>
          </SectionCard>

          <Featured/>
          {detailsOpen ? <ProfileDetails isOwner={isOwner}/> : <ProfileSummary onSeeMore={() => setDetailsOpen(true)}/>}
        </>}
        <Timeline postsOnly={postsOnly}/>

        {false && <>
        <Entries title="Experience" empty="Experience" isOwner={isOwner} count={experience.length}>
          {experience.map(item => <li key={`${item.title}-${item.company}`} className="flex gap-4">
            <Tile>{item.company.charAt(0)}</Tile>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              <p className="text-[13px] text-slate-600">
                {item.companyUrl ? <a href={item.companyUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brand-primary)] hover:underline">{item.company}</a> : item.company}
                {item.type && ` · ${item.type}`}
              </p>
              {(item.period || item.location) && <p className="text-xs text-slate-400">{[item.period, item.location].filter(Boolean).join(' · ')}</p>}
              <ReadMore text={item.description} className="mt-2 text-[13px] leading-5 text-slate-600"/>
              {item.skills && <p className="mt-2 text-xs text-slate-500"><strong className="font-semibold text-slate-700">Skills:</strong> {item.skills.join(' · ')}</p>}
            </div>
          </li>)}
        </Entries>

        <Entries title="Education" empty="Education" isOwner={isOwner} count={education.length}>
          {education.map(item => <li key={`${item.school}-${item.degree}`} className="flex gap-4">
            <Tile><GraduationCap size={22}/></Tile>
            <div><h3 className="text-sm font-semibold text-slate-900">{item.school}</h3><p className="text-[13px] text-slate-600">{[item.degree, item.field].filter(Boolean).join(', ')}</p>
              {item.period && <p className="text-xs text-slate-400">{item.period}</p>}{item.description && <p className="mt-2 text-[13px] text-slate-600">{item.description}</p>}</div>
          </li>)}
        </Entries>

        {projectCaseStudies.length > 0 && <SectionCard title="Projects" action={<Link to="/portfolio" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">See all</Link>}>
          <ul className="grid gap-4 sm:grid-cols-2">{projectCaseStudies.slice(0, 4).map(project => <li key={`${project.discipline}/${project.slug}`}>
            <Link to={projectDetailsPath(project.discipline, project.slug)} className="group block h-full rounded-lg border border-slate-200 p-4 transition hover:border-[var(--brand-primary)]">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">{project.discipline} · {project.kind}</p>
              <h3 className="mt-1 text-sm font-semibold text-slate-900 group-hover:underline">{project.title}</h3>
              <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500">{project.summary}</p>
            </Link>
          </li>)}</ul>
        </SectionCard>}

        <Entries title="Licenses & certifications" empty="Licenses & certifications" isOwner={isOwner} count={certifications.length}>
          {certifications.map(item => <li key={item.name} className="flex gap-4"><Tile><Award size={22}/></Tile>
            <div><h3 className="text-sm font-semibold text-slate-900">{item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{item.name}</a> : item.name}</h3>
              <p className="text-[13px] text-slate-600">{item.issuer}</p>{item.year && <p className="text-xs text-slate-400">Issued {item.year}</p>}</div></li>)}
        </Entries>

        <SectionCard title="Skills"><ul className="flex flex-wrap gap-2">{skills.map(skill => <li key={skill} className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700">{skill}</li>)}</ul></SectionCard>

        {courses.length > 0 && <SectionCard title="Courses & training" action={<Link to="/courses" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">See all</Link>}>
          <ul className="grid gap-3">{courses.slice(0, 4).map(course => <li key={course.slug}>
            <Link to={coursePath(course)} className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5 transition hover:border-[var(--brand-primary)]">
              <span><span className="block text-sm font-semibold text-slate-900 group-hover:underline">{course.title}</span><span className="text-xs text-slate-500">{course.discipline} · {course.level} · {course.format === 'cohort' ? 'Cohort' : 'Individual'}</span></span>
              <span className="text-xs font-semibold text-[var(--brand-primary)]">View →</span>
            </Link>
          </li>)}</ul>
        </SectionCard>}

        <Entries title="Recommendations" empty="Recommendations" isOwner={isOwner} count={recommendations.length}>
          {recommendations.map(item => <li key={item.name}><p className="text-sm font-semibold text-slate-900">{item.name}</p><p className="text-xs text-slate-500">{item.role}</p><ReadMore text={item.text} className="mt-2 text-[13px] leading-5 text-slate-600"/></li>)}
        </Entries>

        {languages.length > 0 && <SectionCard title="Languages"><ul className="grid gap-3 sm:grid-cols-2">{languages.map(item => <li key={item.name} className="flex items-center gap-3"><Languages size={18} className="text-slate-400" aria-hidden="true"/><span><span className="block text-sm font-semibold text-slate-900">{item.name}</span>{item.level && <span className="text-xs text-slate-500">{item.level}</span>}</span></li>)}</ul></SectionCard>}
        </>}
      </main>

      {!postsOnly && <aside className="grid content-start gap-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">GitHub profile</h2>
          <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-xs text-slate-500 hover:text-[var(--brand-primary)] hover:underline">{githubUrl}<span className="sr-only"> (opens in a new tab)</span></a>
          <button type="button" onClick={copyUrl} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[var(--brand-primary)] hover:underline" role="status"><Copy size={14} aria-hidden="true"/>{copied ? 'Copied' : 'Copy link'}</button>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Explore</h2>
          <ul className="mt-3 grid gap-2.5 text-[13px] font-medium">
            {[['/blog', 'Insights & articles'], ['/courses', 'Courses & cohorts'], ['/events', 'Events'], ['/portfolio', 'Portfolio'], ['/book', 'Book a call']].map(([to, label]) => <li key={to}><Link to={to} className="text-slate-700 hover:text-[var(--brand-primary)] hover:underline">{label}</Link></li>)}
          </ul>
        </Card>
        {posts.length > 0 && <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Latest articles</h2>
          <ul className={cx('mt-3 grid gap-3')}>{posts.slice(0, 3).map(post => <li key={post.slug}><Link to={`/blog/${post.slug}`} className="block text-[13px] font-medium leading-snug text-slate-700 hover:text-[var(--brand-primary)] hover:underline">{post.title}<span className="mt-0.5 block text-[11px] font-normal text-slate-400">{post.category}</span></Link></li>)}</ul>
        </Card>}
      </aside>}
    </div>

    <ContactModal open={contactOpen} onClose={() => setContactOpen(false)}/>
    <EditIntroModal key={String(editOpen)} open={editOpen} onClose={() => setEditOpen(false)}/>
  </div>;
}

/** Mount at <Route path="/profile" element={<ProfilePage/>}/>. */
export default function ProfilePage() {
  return <ProfileProvider><ProfileView/><PreviewSwitcher/></ProfileProvider>;
}
