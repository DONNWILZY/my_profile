//src\App.tsx

import SchedulePage from './scheduling/SchedulePage';
import SpeakingPage from './components/SpeakingPage';
import PlatformSaveButton from './dashboard/PlatformSaveButton';
import Dashboard from './dashboard/Dashboard';
import {Courses, CourseDetails} from './components/course/Courses';
import {DigitalProducts, DigitalProductDetails} from './components/products/DigitalProducts';
import {Shop, ProductDetails} from './components/products/Shop';
import CartPage from './components/products/CartPage';
import CheckoutPage from './components/products/CheckoutPage';
import ContactPage from './components/ContactPage';
import {ProjectCollection,ProjectDetails} from './components/projects/ProjectPages';
import {baseProjectDetailsPath,disciplinePortfolioPath} from './projectCatalog';
import DisciplinePortfolio from './components/DisciplinePortfolio';
import Footer from './components/Footer';
import PageMetadata from './components/blog/PageMetadata';
import {brand} from './brand';
import HomeIntroduction from './components/HomeIntroduction';
import profilePortrait from '../my profile/images/IMG-20190225-WA0024.jpg';
import {Community} from './components/ExplorePages';
import ProfilePage from './components/profile/ProfilePage';
import {ProfileNotePage} from './components/profile/Timeline';
import BlogPage from './components/blog/BlogPage';
import BlogPostPage from './components/blog/BlogPostPage';
import Hero from './components/Hero';
import Header from './components/Header';
import AuthPage from './components/auth/AuthPage';
import AuthFlowPage from './components/auth/AuthFlowPage';
import LegalPage from './components/auth/LegalPage';
import {lazy,Suspense,useEffect,useState} from 'react';
import {Link,Navigate,Route,Routes,useLocation,useParams} from 'react-router-dom';
import {motion,useReducedMotion} from 'framer-motion';
import {BookOpen, Facebook, Github, Globe, Instagram, Linkedin, MessageCircle, Pin, Search, Twitter, Video} from 'lucide-react';
import {projects,events,socials,type Project} from './data';
import {posts} from './blogData';
import FormPage from './forms/FormPage';
const portrait=profilePortrait;
const Admin=lazy(()=>import('./admin/Admin'));
function ButtonLink({to,children,outline=false}:{to:string;children:React.ReactNode;outline?:boolean}){return <Link to={to} className={outline?'btn-light':'btn-primary'}>{children}</Link>}
function LegacySoftwareProjectRedirect(){const {slug}=useParams();return <Navigate to={'/software-development/projects/'+slug} replace/>;}
function Reveal({children,className=''}:{children:React.ReactNode;className?:string}){const reduced=useReducedMotion();return <motion.div initial={reduced?false:{opacity:0,y:22}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.08}} transition={{duration:.6,ease:'easeOut'}} className={className}>{children}</motion.div>}
function Head({kicker,title,description}:{kicker:string;title:string;description?:string}){return <div className="mb-10 max-w-3xl"><p className="eyebrow mb-4">{kicker}</p><h1 className="display text-4xl sm:text-5xl lg:text-6xl">{title}</h1>{description&&<p className="prose-copy mt-6">{description}</p>}</div>}
function Home(){const [activeService,setActiveService]=useState(0);const offerings=[{title:'Software development',copy:'Thoughtful web applications, dependable backend systems, and digital products built around your needs.',to:'/software-development'},{title:'Digital Marketing',copy:'Connect with the right audience through search, content, and a clear strategy for sustainable growth.',to:'/marketing'},{title:'Courses & Cohort Training',copy:'Explore practical individual courses or a shared learning experience for your team or community.',to:'/courses'},{title:'Speaking & Workshops',copy:'Practical conversations about technology, digital skills, and turning ideas into opportunities.',to:'/speaking'}];return <div className="reference-home">
<Hero/>
<HomeIntroduction/>
<section className="reference-about reference-inner"><div><p>I bring an interdisciplinary approach to building products, growing brands, and sharing ideas that make a difference.</p><p>From the first line of code to the story that reaches your audience, I focus on clarity, usefulness, and thoughtful execution.</p><div className="reference-facts">{[['Build','Software & digital products'],['Grow','Marketing & brand strategy'],['Share','Speaking & community'],['Connect','Nigeria & beyond']].map(([value,label])=><div key={value}><strong>{value}</strong><span>{label}</span></div>)}</div></div><img src={portrait} alt={`${brand.fullName}, engineer and digital strategist`} loading="lazy"/></section>
<section className="reference-services"><div className="reference-inner"><div className="reference-section-heading"><h2>Services Provided</h2><Link className="reference-pill" to="/book">Book a session </Link></div><div className="service-layout"><div>{offerings.map((service,i)=><div className="reference-service" key={service.title}><button aria-expanded={activeService===i} onClick={()=>setActiveService(i)}>{service.title}</button>{activeService===i&&<div className="service-detail"><p>{service.copy}</p><Link to={service.to}>Explore service </Link></div>}</div>)}</div><div className="service-photo"><img src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85" alt="A bright office for thoughtful work" loading="lazy"/></div></div></div></section>
<section className="reference-session"><div className="reference-inner"><div className="session-banner"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85" alt="People collaborating on a project" loading="lazy"/><div><h2>Personalized 1:1<br/>Strategy Sessions</h2><p>A focused conversation about your ideas, your goals,<br/>and the next steps to move forward.</p><Link className="reference-pill" to="/book">Book a session </Link></div></div></div></section>
<section className="reference-insights"><div className="reference-section-heading"><h2>Ideas & Insights</h2><Link className="reference-pill" to="/blog">View all </Link></div><div className="insights-grid">{posts.slice(0,3).map((post,i)=><Link className={'insight-tile insight-'+i} key={post.slug} to={'/blog/'+post.slug}><img src={['https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1000&q=85','https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=700&q=85','https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=85'][i]} alt="" loading="lazy"/><div><span>{post.category} ? Draft</span><h3>{post.title}</h3></div></Link>)}</div></section>
</div>}
function ProjectCard({project:p}:{project:Project}){return <Reveal className="card-hover overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"><Link to={baseProjectDetailsPath(p)} className="project-card-link block h-full"><div className={`flex h-48 items-center justify-center bg-gradient-to-br ${p.accent}`}><span className="grid h-28 w-28 rotate-[-7deg] place-items-center rounded-[2rem] bg-white/85 font-display text-3xl font-extrabold tracking-tight text-navy shadow-lg">{p.mark}</span></div><div className="p-7"><span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-royal">{p.category}</span><h3 className="mt-4 font-display text-xl font-extrabold">{p.title}</h3><p className="mt-3 min-h-20 text-sm leading-7 text-slate-600">{p.summary}</p><div className="mt-5 flex flex-wrap gap-2">{p.tags.map(t=><span key={t} className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-500">{t}</span>)}</div><span className="mt-6 inline-block text-sm font-semibold text-royal">View project details</span></div></Link></Reveal>}
function Portfolio(){const [filter,setFilter]=useState('All');const [query,setQuery]=useState('');const visible=projects.filter(p=>(filter==='All'||p.category===filter)&&[p.title,p.summary,...p.tags].join(' ').toLowerCase().includes(query.toLowerCase()));return <div className="container-wide py-20"><Head kicker="Portfolio explorer" title="Work across code, product & growth." description="Explore selected work by discipline, technology and business focus. Open a project to explore its scope, approach, and resources."/><nav aria-label="Project collections" className="mb-8 flex flex-wrap gap-3"><Link to="/software-development/projects" className="btn-light">Software development projects</Link><Link to="/marketing/projects" className="btn-light">Marketing projects</Link></nav><div className="mb-9 flex flex-wrap items-center justify-between gap-5"><div className="flex flex-wrap gap-2">{['All','Software Development','Growth','Product'].map(f=><button key={f} type="button" aria-pressed={filter===f} onClick={()=>setFilter(f)} className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${filter===f?'bg-royal text-white':'bg-white text-slate-600 hover:bg-blue-50'}`}>{f}</button>)}</div><label className="flex w-full items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-3 sm:w-72"><Search size={18} className="text-slate-400"/><span className="sr-only">Search projects</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects..." className="w-full bg-transparent text-sm outline-none"/></label></div>{visible.length?<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{visible.map(p=><ProjectCard key={p.title} project={p}/>)}</div>:<div className="rounded-3xl bg-white p-12 text-center text-slate-500">No matching projects. Try another filter.</div>}</div>}
function About(){const socialIcons: Record<string, typeof Github>={GitHub:Github,Facebook,LinkedIn:Linkedin,X:Twitter,WhatsApp:MessageCircle,Instagram,Medium:BookOpen,Pinterest:Pin,TikTok:Video};return <div className="about-page">
<section className="about-heading"><span className="about-tag">About me</span><h1>Turning Ideas into<br/>Purposeful Impact</h1><p>Meet the person behind the code, the strategy, and the stories.<br/>Building useful things. Helping people move forward.</p></section>
<section className="about-mosaic" aria-label="My work, values, and connections">
<div className="about-grid-photo about-community"><img src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1000&q=85" alt="People sharing ideas around a table" fetchPriority="high"/></div>
<div className="about-socials">{socials.map(social=>{const Icon=socialIcons[social.name]??Globe;return <a key={social.name} href={social.url} target="_blank" rel="noreferrer" aria-label={'Find me on '+social.name}><Icon size={22}/></a>})}</div>
<article className="about-tile about-location"><strong>Nigeria</strong><div><h2>Based here. Building everywhere.</h2><p>Connecting with people and opportunities across borders.</p></div></article>
<article className="about-tile about-disciplines"><strong>3</strong><div><h2>Connected Disciplines</h2><p>Software development, digital marketing, and public speaking. Different skills, one thoughtful approach.</p></div></article>
<article className="about-tile about-dedication"><strong>100%</strong><div><h2>Dedication</h2><p>Care and intention in every line of code, every strategy, and every conversation.</p></div></article>
<article className="about-tile about-mission"><strong>1</strong><div><h2>Mission</h2><p>Turn ambitious ideas into useful solutions that make a difference.</p></div></article>
<article className="about-tile about-curiosity"><strong>Always</strong><div><h2>Curious</h2><p>Learning, exploring, and finding better ways to solve real problems.</p></div></article>
<div className="about-grid-photo about-collaboration"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85" alt="A collaborative conversation in a shared office" loading="lazy"/></div>
</section>
<section className="about-story"><div className="about-story-title"><span>MY VALUES</span><h2>Curiosity<br/>& Creativity</h2></div><div className="about-story-copy"><p>I'm {brand.fullName}, a software engineer, digital marketing strategist, and public speaker. I enjoy taking complex ideas and shaping them into products and strategies that people can actually use.</p><p>Curiosity connects everything I do. Whether Im designing a backend system, exploring a new audience, or preparing a talk, I start by asking questions, listening closely, and understanding the people behind the problem.</p><p>Creativity turns that understanding into action: practical technology, clear stories, and experiences that feel intuitive.</p></div></section>
<section className="about-story"><div className="about-story-title"><span>MY MISSION</span><h2>Building Technology.<br/>Connecting People.</h2></div><div className="about-story-copy"><p>I work at the intersection of technology and growth. My software work spans backend architecture, APIs, web applications, and digital platforms. My marketing work brings together strategy, content, SEO, and customer acquisition.</p><p>Across these disciplines, my approach stays consistent: understand the problem, build a thoughtful solution, and learn from its impact. I also share what I learn through speaking and conversations about digital skills and opportunities in technology.</p><p>I want my work to help people and businesses take their next meaningful step.</p><Link className="about-contact" to="/contact">Lets build something together </Link></div></section>
</div>}
function Events(){return <div className="container-wide py-20"><Head kicker="Events & appearances" title="Where ideas meet people." description="Past speaking appearances and future event announcements. Only confirmed events are listed."/><div className="grid gap-5">{events.map(e=><Reveal key={e.title} className="flex flex-col gap-5 rounded-3xl bg-white p-8 shadow-sm md:flex-row md:items-center"><div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-blue-100 font-display text-2xl font-extrabold text-royal">{e.year}</div><div className="flex-1"><p className="eyebrow">{e.type} · {e.location}</p><h2 className="mt-2 font-display text-2xl font-bold">{e.title}</h2><p className="mt-2 text-sm leading-7 text-slate-600">{e.description}</p><div className="mt-4"><PlatformSaveButton kind="event" id={e.title}/></div></div></Reveal>)}</div><Reveal className="mt-10 rounded-3xl bg-blue-50 p-9"><h2 className="font-display text-2xl font-bold">Hosting an event?</h2><p className="mt-3 text-slate-600">Let’s talk about workshops, keynotes and panel conversations.</p><div className="mt-6"><ButtonLink to="/book">Request a speaker</ButtonLink></div></Reveal></div>}
function NotFound(){return <div className="container-wide py-32 text-center"><h1 className="display text-6xl">Page not found.</h1><p className="my-7 text-slate-600">That route doesn’t exist.</p><ButtonLink to="/">Back home</ButtonLink></div>}
export default function App(){
  const loc=useLocation();
  const isDashboard=loc.pathname==='/dashboard'||loc.pathname.startsWith('/dashboard/');
  const isAdmin=loc.pathname==='/admin'||loc.pathname.startsWith('/admin/');
  const isDisciplinePortfolio=loc.pathname===disciplinePortfolioPath('software')||loc.pathname.startsWith(disciplinePortfolioPath('software')+'/')||loc.pathname==='/marketing'||loc.pathname.startsWith('/marketing/');
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[loc.pathname]);
  const shellClass=isAdmin?'min-h-screen admin-shell':isDashboard?'min-h-screen dashboard-shell':isDisciplinePortfolio?'min-h-screen portfolio-shell':loc.pathname==='/'?'min-h-screen reference-shell':loc.pathname==='/about'?'min-h-screen reference-shell about-shell':'min-h-screen';
  return <div className={shellClass}>
    {!isDashboard&&!isAdmin&&<Header/>}
    <PageMetadata/>
    <main id="main-content" tabIndex={-1}>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<div className="grid min-h-screen place-items-center" role="status">Loading admin workspace…</div>}><Admin/></Suspense>}/>
        <Route path="/dashboard/*" element={<Dashboard/>}/>
        <Route path="/" element={<Home/>}/>
        <Route path="/about" element={<About/>}/>
        <Route path="/profile" element={<ProfilePage/>}/>
        <Route path="/profile/notes/:slug" element={<ProfileNotePage/>}/>
        <Route path="/software" element={<Navigate to="/software-development" replace/>}/>
        <Route path="/software/projects" element={<Navigate to="/software-development/projects" replace/>}/>
        <Route path="/software/projects/:slug" element={<LegacySoftwareProjectRedirect/>}/>
        <Route path="/software-development" element={<DisciplinePortfolio key="software" discipline="software"/>}/>
        <Route path="/marketing" element={<DisciplinePortfolio key="marketing" discipline="marketing"/>}/>
        <Route path="/portfolio" element={<Portfolio/>}/>
        <Route path="/speaking" element={<SpeakingPage/>}/>
        <Route path="/blog" element={<BlogPage/>}/>
        <Route path="/blog/:slug" element={<BlogPostPage/>}/>
        <Route path="/events" element={<Events/>}/>
        <Route path="/book" element={<SchedulePage/>}/>
        <Route path="/contact" element={<ContactPage/>}/>
        <Route path="/shop" element={<Shop/>}/>
        <Route path="/shop/:slug" element={<ProductDetails/>}/>
        <Route path="/cart" element={<CartPage/>}/>
        <Route path="/checkout" element={<CheckoutPage/>}/>
        <Route path="/login" element={<AuthPage key="login" mode="login"/>}/>
        <Route path="/signup" element={<AuthPage key="signup" mode="signup"/>}/>
        <Route path="/f/:slug" element={<FormPage/>}/>
        <Route path="/forgot-password" element={<AuthFlowPage mode="forgot"/>}/>
        <Route path="/forgot-password/sent" element={<AuthFlowPage mode="forgot-sent"/>}/>
        <Route path="/reset-password" element={<AuthFlowPage mode="reset"/>}/>
        <Route path="/reset-password/done" element={<AuthFlowPage mode="reset-done"/>}/>
        <Route path="/verify-email" element={<AuthFlowPage mode="verify-email"/>}/>
        <Route path="/verify-email/confirm" element={<AuthFlowPage mode="verify-confirm"/>}/>
        <Route path="/login/2fa" element={<AuthFlowPage mode="two-factor"/>}/>
        <Route path="/login/recovery" element={<AuthFlowPage mode="recovery"/>}/>
        <Route path="/terms" element={<LegalPage kind="terms"/>}/>
        <Route path="/privacy" element={<LegalPage kind="privacy"/>}/>
        <Route path="/training" element={<Navigate to="/courses" replace/>}/>
        <Route path="/courses" element={<Courses/>}/>
        <Route path="/courses/:slug" element={<CourseDetails key="individual" format="individual"/>}/>
        <Route path="/courses/cohorts/:slug" element={<CourseDetails key="cohort" format="cohort"/>}/>
        <Route path="/digital-products" element={<DigitalProducts/>}/>
        <Route path="/digital-products/:slug" element={<DigitalProductDetails/>}/>
        <Route path="/community" element={<Community/>}/>
        <Route path="/software-development/projects" element={<ProjectCollection key="software-projects" discipline="software"/>}/>
        <Route path="/marketing/projects" element={<ProjectCollection key="marketing-projects" discipline="marketing"/>}/>
        <Route path="/software-development/projects/:slug" element={<ProjectDetails discipline="software"/>}/>
        <Route path="/marketing/projects/:slug" element={<ProjectDetails discipline="marketing"/>}/>
        <Route path="*" element={<NotFound/>}/>
      </Routes>
    </main>
    {!isDashboard&&!isAdmin&&<Footer/>}
  </div>;
}
