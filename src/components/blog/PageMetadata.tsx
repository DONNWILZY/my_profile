import {caseStudyForPath} from '../../projectCatalog';
import {courses, courseForPath} from '../../courseCatalog';
import {digitalProductForPath} from '../products/digitalProductsData';
import {products as shopProducts} from '../products/productCatalog';
import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {brand, pageMetadata} from '../../brand';
import {posts} from '../../blogData';
import {authPageData} from '../auth/authPageData';

export default function PageMetadata(){
  const {pathname} = useLocation();
  useEffect(()=>{
    const adminPage = pathname === '/admin' || pathname.startsWith('/admin/');
    const authMode = pathname === '/login' ? 'login'
      : pathname === '/signup' ? 'signup'
      : pathname === '/forgot-password' ? 'forgot'
      : pathname === '/forgot-password/sent' ? 'forgot-sent'
      : pathname === '/reset-password' ? 'reset'
      : pathname === '/reset-password/done' ? 'reset-done'
      : pathname === '/verify-email' ? 'verify-email'
      : pathname === '/verify-email/confirm' ? 'verify-confirm'
      : pathname === '/login/2fa' ? 'two-factor'
      : pathname === '/login/recovery' ? 'recovery'
      : undefined;
    const article = pathname.startsWith('/blog/') ? posts.find(post=>`/blog/${post.slug}` === pathname) : undefined;
    const project = caseStudyForPath(pathname);
    const dashboardSlug = /^\/dashboard\/courses\/([^/]+)\/?$/.exec(pathname)?.[1];
    const studyPlan = courses.find(course => course.slug === dashboardSlug);
    const offering = courseForPath(pathname) ?? digitalProductForPath(pathname);
    const shopMatch = /^\/shop\/([^/]+)\/?$/.exec(pathname);
    const shopProduct = shopMatch ? shopProducts.find(product=>product.slug === shopMatch[1]) : undefined;
    const page = authMode
      ? {title: `${authPageData[authMode].title} | ${brand.fullName}`, description: authPageData[authMode].description}
      : adminPage
      ? {title: `Admin | ${brand.fullName}`, description: 'Private administration workspace.'}
      : studyPlan
      ? {title: `${studyPlan.title} - My Study Plan | ${brand.fullName}`, description: `Review the outline and keep personal notes for ${studyPlan.title}.`}
      : offering
      ? {title: `${offering.title} | ${brand.fullName}`, description: offering.summary}
      : shopProduct
      ? {title: `${shopProduct.title} | Shop | ${brand.fullName}`, description: shopProduct.summary}
      : project
      ? {title: `${project.title} | ${brand.fullName}`, description: project.summary}
      : article
      ? {title: `${article.title} | ${brand.fullName}`, description: article.excerpt}
      : pageMetadata(pathname);
    document.title = page.title;
    const siteUrl = import.meta.env.VITE_SITE_URL?.trim() || brand.siteUrl;
    const siteBase = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
    const canonicalUrl = new URL(pathname.replace(/^\/+/, ''), siteBase).href;
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(document.createElement('link'));
    canonical.rel = 'canonical';
    canonical.href = canonicalUrl;
    const setMeta = (attribute: 'name'|'property', key: string, value: string)=>{
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if(!element){
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.append(element);
      }
      element.content = value;
    };
    setMeta('name', 'description', page.description);
    const privatePage = adminPage || authMode || pathname === '/dashboard' || pathname.startsWith('/dashboard/')
      || pathname === '/cart' || pathname === '/checkout';
    const draftArticle = pathname.startsWith('/blog/') && article?.date.toLowerCase().includes('draft');
    setMeta('name', 'robots', privatePage || draftArticle || page.title.startsWith('Page not found')
      ? 'noindex, nofollow'
      : 'index, follow');
    setMeta('property', 'og:title', page.title);
    setMeta('property', 'og:description', page.description);
    setMeta('property', 'og:type', article ? 'article' : 'website');
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:title', page.title);
    setMeta('name', 'twitter:description', page.description);
  },[pathname]);
  return null;
}
