//src\profile\profileData.ts

import {brand} from '../../brand';
import portrait from '../../../my profile/images/IMG-20190225-WA0024.jpg';

/**
 * Everything on the /profile page except the Notes timeline lives here.
 * Edit the text, add sections, and leave a list empty to hide that section for visitors.
 */

export const owner = {
  id: 'owner',
  name: brand.fullName,
  avatar: portrait as string,
  /** URL of a cover photo, e.g. '/images/cover.jpg'. Without one, a solid brand color is shown. */
  coverImage: undefined as string | undefined,
  headline: 'Software engineer · Digital marketing strategist · Public speaker',
  /** Shown under the headline when set, e.g. 'Lagos, Nigeria'. */
  location: '',
  company: 'GleegX',
  website: 'https://www.gleegx.com',
  about:
    'Software developer and digital technology advocate. I build web and mobile applications that help businesses solve real problems, and I produce practical educational and training content, including professional cybersecurity materials.\n\nI founded GleegX, a full growth marketing company that helps brands scale, and I work to drive the adoption of digital technologies across Africa.',
};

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
];

// TODO: add your own entries. Empty lists are hidden from visitors.
export const education: Education[] = [];
export const certifications: Certification[] = [];
export const languages: LanguageSkill[] = [];
export const recommendations: Recommendation[] = [];

export const skills = [
  'Web development', 'Web design', 'Mobile app development', 'Cybersecurity training',
  'Digital marketing', 'Growth marketing', 'Training content development', 'Public speaking',
];
