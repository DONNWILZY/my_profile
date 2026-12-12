//src\data.ts

import {brand} from './brand';
export type Project={slug:string;title:string;category:'Software Development'|'Growth'|'Product';summary:string;tags:string[];link:string;accent:string;mark:string};
export const projects:Project[]=[
{slug:'my-lpg-hub',title:'My LPG Hub',category:'Product',summary:'An LPG marketplace bringing vendors, customers and delivery operations into one digital experience.',tags:['Marketplace','Laravel','Operations'],link:'https://mylpg.site/',accent:'from-blue-100 to-indigo-50',mark:'LPG'},
{slug:'raywills-career',title:'Raywills Career',category:'Product',summary:'A career and skills platform connecting talent, hiring and professional learning.',tags:['HR Tech','Talent','Platform'],link:'https://raywillscareer.online/',accent:'from-violet-100 to-fuchsia-50',mark:'RC'},
{slug:'gleegx-media',title:'GleegX Media',category:'Growth',summary:'Digital marketing, SEO and lead generation initiatives for brands and businesses.',tags:['SEO','Content','Lead generation'],link:'https://www.gleegx.com/',accent:'from-sky-100 to-cyan-50',mark:'GX'},
{slug:'authentication-verification',title:'Authentication & Verification',category:'Software Development',summary:'Authentication flows including sign-up, sign-in and email verification.',tags:['Backend','Auth','Security'],link:'https://github.com/DONNWILZY/Login_Signup_auth-emailVerification',accent:'from-slate-100 to-blue-50',mark:'API'},
{slug:'booking-system',title:'Booking System',category:'Software Development',summary:'An appointment scheduling interface and booking workflow experiment.',tags:['Web','UX','Booking'],link:'https://github.com/DONNWILZY/bookingSystem',accent:'from-blue-100 to-teal-50',mark:'BOOK'},
{slug:'gleegx-tv',title:'GleegX TV',category:'Software Development',summary:'A digital content-platform project exploring publishing and backend workflows.',tags:['Content','Web app','Backend'],link:'https://github.com/DONNWILZY/gleegxTv',accent:'from-orange-100 to-rose-50',mark:'TV'}
];
export const services=[
{slug:'software',title:'Software development',description:'Reliable digital products, crafted from concept to launch.',items:['Web application development','Backend APIs & integrations','Mobile app architecture','Authentication & database systems','Technical consulting & product strategy']},
{slug:'marketing',title:'Digital Marketing & Growth',description:'Make your brand discoverable, memorable and commercially effective.',items:['Digital strategy & growth roadmaps','SEO and organic acquisition','Social media & content strategy','Lead generation & conversion funnels','Campaign analysis and optimisation']}
];
export const socials=brand.socials;
export const events=[{title:'Google I/O Extended 2023 — GDG Uyo',type:'Past appearance',location:'Uyo, Nigeria',description:'Community speaking engagement exploring technology and digital skills.',year:'2023'}];
