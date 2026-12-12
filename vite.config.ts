import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import brand from './src/brand/brand.json';
import {projectCaseStudies} from './src/projectCatalog';
import {products as shopProducts} from './src/components/products/productCatalog';

const base = process.env.GITHUB_PAGES === 'true' ? '/my_profile/' : '/';
const escapeHtml = (value: string)=>value.replace(/[&<>"']/g, character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]!));
const kebab = (value: string)=>value.replace(/[A-Z]/g, letter=>`-${letter.toLowerCase()}`);
const colorTokens = Object.entries(brand.colors).flatMap(([name,hex])=>{
  const rgb = [1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16)).join(' ');
  return [`--brand-${kebab(name)}:${hex}`,`--brand-${kebab(name)}-rgb:${rgb}`];
});
const theme = `:root{${[...colorTokens,`--brand-font-body:'${brand.fonts.body}'`,`--brand-font-display:'${brand.fonts.display}'`].join(';')}}`;
const home = brand.pages['/'];
const publicPaths = [
  '/', '/about', '/profile', '/software', '/marketing', '/portfolio',
  '/software/projects', '/marketing/projects', '/speaking', '/blog',
  '/events', '/book', '/contact', '/courses', '/digital-products', '/shop', '/community',
];
const htmlValues: Record<string,string> = {
  NAME: brand.name,
  FULL_NAME: brand.fullName,
  TITLE: `${home.title} | ${brand.fullName}`,
  DESCRIPTION: home.description,
  PRIMARY: brand.colors.primary,
  TAGLINE: brand.tagline,
  MARK: `${base}${brand.assets.mark}`,
  MANIFEST: `${base}${brand.assets.manifest}`,
};

export default defineConfig(({mode})=>{
 const siteUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL?.trim() || brand.siteUrl;
 const siteBase = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
 const absoluteUrl = (pathname: string)=>new URL(pathname.replace(/^\/+/, ''), siteBase).href;
 const sitemapPaths = [
   ...publicPaths,
   ...projectCaseStudies.map(project=>`/${project.discipline}/projects/${project.slug}`),
   ...shopProducts.map(product=>`/shop/${product.slug}`),
 ];
 const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths.map(path=>`  <url><loc>${escapeHtml(absoluteUrl(path))}</loc></url>`).join('\n')}\n</urlset>\n`;
 const robots = `User-agent: *\nAllow: /\nDisallow: /api/\n\n# Dashboard, account, draft, and unknown pages are marked noindex by the app.\n# Keep them crawlable so search engines can see the noindex directive.\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`;
 const llm = `# ${brand.fullName}\n\n> ${brand.description}\n\n## Main pages\n${publicPaths.map(path=>`- [${path === '/' ? 'Home' : path.slice(1).replaceAll('/', ' / ')}](${absoluteUrl(path)})`).join('\n')}\n\n## Projects\n${projectCaseStudies.map(project=>`- [${project.title}](${absoluteUrl(`/${project.discipline}/projects/${project.slug}`)}): ${project.summary}`).join('\n')}\n\n## Shop products\n${shopProducts.map(product=>`- [${product.title}](${absoluteUrl(`/shop/${product.slug}`)}): ${product.summary}`).join('\n')}\n\n## Indexing\nDashboard, cart, checkout, and account pages are private utility pages and are excluded from the sitemap. Blog articles marked as drafts are not published content.\n`;
 const socialImage = absoluteUrl(brand.assets.socialImage);
 const seoFiles = {
   name: 'seo-files',
   generateBundle(this: {emitFile: (file: {type: 'asset'; fileName: string; source: string})=>void}) {
     this.emitFile({type: 'asset', fileName: 'sitemap.xml', source: sitemap});
     this.emitFile({type: 'asset', fileName: 'robots.txt', source: robots});
     this.emitFile({type: 'asset', fileName: 'llm.txt', source: llm});
   },
 };
 return {
  base,
  server: {proxy: {'/api/schedule': {target: 'http://127.0.0.1:8787', changeOrigin: false}}},
  plugins: [react(), seoFiles, {
    name: 'shared-brand',
    transformIndexHtml(html){
      return {
        html: html.replace(/__BRAND_([A-Z_]+)__/g, (token,key:string)=>key === 'SOCIAL_IMAGE' ? escapeHtml(socialImage) : key === 'SITE_URL' ? escapeHtml(siteUrl) : key in htmlValues ? escapeHtml(htmlValues[key]) : token),
        tags: [{tag:'style',attrs:{id:'brand-theme'},children:theme,injectTo:'head-prepend'}],
      };
    },
  }],
 };
});
