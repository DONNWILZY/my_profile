//src\profile\profileData.ts

import {brand} from '../../brand';
import portrait from '../../../my profile/images/official_photi.jpg';
import coverPhoto from '../../../my profile/images/office_elib.jpg';

/**
 * Everything on the /profile page except the Notes timeline lives here.
 * Edit the text, add sections, and leave a list empty to hide that section for visitors.
 */

export const owner = {
  id: 'owner',
  name: brand.fullName,
  avatar: portrait as string,
  /** URL of a cover photo, e.g. '/images/cover.jpg'. Without one, a solid brand color is shown. */
  coverImage: coverPhoto as string,
  headline: 'Software engineer · Digital strategist · Public speaker',
  /** Shown under the headline when set, e.g. 'Lagos, Nigeria'. */
  location: 'Uyo, Akwa Ibom, Nigeria',
  company: 'GleegX',
  website: 'https://www.gleegx.com',
  about:
    'Software developer and digital technology advocate. I build web and mobile applications that help businesses solve real problems, and I produce practical educational and training content, including professional cybersecurity materials.\n\nI founded GleegX, a full growth marketing company that helps brands scale, and I work to drive the adoption of digital technologies across Africa.',
};

/** Quick links shown beside Contact info on the public profile. */
export const profileLinks = [
  {label: 'Selar', url: 'https://selar.com/godswilleffiong'},
  // {label: 'Nestude', url: 'https://nestude.com/'},
  // {label: 'Podcast', url: '/speaking', internal: true},
];

export type Experience = {title: string; company: string; companyUrl?: string; type?: string; period?: string; location?: string; description: string; skills?: string[]};
export type Education = {school: string; degree: string; field?: string; period?: string; description?: string};
export type Certification = {name: string; issuer: string; year?: string; url?: string};
export type LanguageSkill = {name: string; level?: string};
export type Recommendation = {name: string; role: string; text: string};

export const experience: Experience[] = [
  {
    title: 'Founder',
    company: 'GleegX',
    companyUrl: 'https://www.gleegx.com',
    description: 'A full growth marketing company that helps brands scale, combining strategy, content and digital technology.',
    skills: ['Growth marketing', 'Digital marketing', 'Brand strategy'],
  },
  {
    title: 'ICT Instructor',
    company: 'Access World Technologies',
    period: '2018',
    location: 'Akwa Ibom, Nigeria',
    description: 'Delivered ICT instruction through the Akwa Ibom State Secondary Education Board, helping learners build practical digital skills.',
    skills: ['ICT instruction', 'Digital literacy', 'Training delivery'],
  },
  {
    title: 'Software Developer & Digital Technology Advocate',
    company: 'Independent',
    description: 'Building web platforms and mobile applications that solve real-time business problems, and driving the adoption of digital technologies across Africa.',
    skills: ['Web development', 'Web design', 'Mobile apps'],
  },
  {
    title: 'Trainer & Content Creator',
    company: 'Independent',
    description: 'Producing educational and training content, including professional cybersecurity course materials.',
    skills: ['Cybersecurity training', 'Course design'],
  },
  {
    title: 'Secretary',
    company: 'Austomson Nigeria Ltd',
    period: '2010 – 2011',
    location: 'Uyo, Nigeria',
    description: 'Supported office administration and day-to-day operations for a company working under Champion Breweries.',
    skills: ['Administration', 'Communication', 'Operations support'],
  },
];

export const education: Education[] = [
  {
    school: 'Heritage Polytechnic',
    degree: 'Higher National Diploma (HND)',
    field: 'Computer Science',
    period: '2016 – 2018',
    description: 'Studied computer science at the Eket, Akwa Ibom State campus.',
  },
  {
    school: 'Foundation College of Technology',
    degree: 'National Diploma (ND)',
    field: 'Networking & System Security',
    period: '2013 – 2015',
    description: 'Studied networking fundamentals, systems, and security practices.',
  },
  {
    school: 'New World System Technology',
    degree: 'ICT training',
    field: 'Data Processing & Information Technology',
    period: '2009',
  },
  {
    school: 'Ibesikpo Secondary Commercial School',
    degree: 'Senior Secondary Certificate (SSCE)',
    period: '2003 – 2009',
    description: 'Secondary education at Nung Udoe, Ibesikpo Asutan.',
  },
  {
    school: 'Lutheran Primary School',
    degree: 'First School Leaving Certificate (FSLC)',
    period: '1997 – 2003',
    description: 'Primary education at Nung Udoe, Ibesikpo Asutan.',
  },
];

export const certifications: Certification[] = [
  {
    name: 'Data Processing & Information Technology',
    issuer: 'New World System Technology',
    year: '2009',
  },
];

export const languages: LanguageSkill[] = [
  {name: 'English', level: 'Professional working proficiency'},
];
export const recommendations: Recommendation[] = [];
export const interests = ['Coding', 'Traveling', 'Reading'];

export const skills = [
  'Web development', 'Web design', 'Mobile app development', 'Cybersecurity training',
  'Digital marketing', 'Growth marketing', 'Training content development', 'Public speaking',
];
