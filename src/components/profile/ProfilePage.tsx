import {Link} from 'react-router-dom';
import {brand} from '../../brand';
import {socials} from '../../data';

const focusAreas = ['Software engineering', 'Digital marketing & SEO', 'Speaking & workshops'];

export default function ProfilePage() {
  return <div className="container-wide py-20">
    <div className="mb-12 max-w-3xl">
      <p className="eyebrow mb-4">Profile</p>
      <h1 className="display text-4xl sm:text-5xl lg:text-6xl">{brand.fullName}</h1>
      <p className="prose-copy mt-6">{brand.description}</p>
    </div>
    <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-3xl bg-white p-8 shadow-sm sm:p-10">
        <h2 className="font-display text-2xl font-bold text-navy">At a glance</h2>
        <dl className="mt-7 grid gap-6 sm:grid-cols-2">
          <div><dt className="text-sm font-semibold text-slate-500">Based in</dt><dd className="mt-1 text-slate-800">{brand.location}</dd></div>
          <div><dt className="text-sm font-semibold text-slate-500">Work style</dt><dd className="mt-1 text-slate-800">Building with purpose, growing with intention</dd></div>
        </dl>
        <h3 className="mt-9 font-display text-lg font-bold text-navy">Focus areas</h3>
        <ul className="mt-4 flex flex-wrap gap-3">{focusAreas.map(area=><li key={area} className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-royal">{area}</li>)}</ul>
      </section>
      <section className="rounded-3xl bg-navy p-8 text-white sm:p-10">
        <p className="eyebrow text-blue-200">A little more</p>
        <h2 className="mt-3 font-display text-2xl font-bold">Technology, people, and useful ideas.</h2>
        <p className="mt-4 text-sm leading-7 text-blue-100/80">I enjoy turning complex ideas into useful digital experiences and sharing what I learn with others. More profile details, including experience and education, will be added here.</p>
        <div className="mt-7 flex flex-wrap gap-3">{socials.map(social=><a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-4 py-2 text-sm hover:bg-white/10">{social.name}</a>)}</div>
        <Link to="/contact" className="mt-8 inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-navy hover:bg-blue-50">Get in touch</Link>
      </section>
    </div>
  </div>;
}
