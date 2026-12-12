//src\blogData.ts

export type BlogSection = {
  heading: string;
  paragraphs: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  category: string;
  date: string;
  excerpt: string;
  body: string;
  /** Optional cover image URL. Without it, a branded gradient cover is drawn. */
  image?: string;
  /** Optional article sections. They drive the "In this article" list. */
  sections?: BlogSection[];
};

export const posts: BlogPost[] = [
  {
    slug: 'software-meets-growth',
    title: 'Where software development meets digital growth',
    category: 'Strategy',
    date: 'Editorial draft',
    excerpt: 'Products become more valuable when software and marketing solve the same customer problem.',
    body: 'A strong digital product is not only technically dependable. It also has to be discoverable, understandable, and valuable to the people it serves. My approach brings product software, analytics, user experience, and digital growth into the same conversation.',
    sections: [
      {
        heading: 'One problem, two disciplines',
        paragraphs: [
          'A strong digital product is not only technically dependable. It also has to be discoverable, understandable, and valuable to the people it serves.',
          'When engineering and marketing work from separate briefs, the product ships with a story nobody can find, or a campaign promises something the product cannot do yet.',
        ],
      },
      {
        heading: 'Put analytics in the first sprint',
        paragraphs: [
          'Decide what success looks like before the first screen is built. Sign-ups, activation, and repeat use should be measurable from day one.',
          'That makes every release a small experiment instead of a guess.',
        ],
      },
      {
        heading: 'Let growth feedback shape the roadmap',
        paragraphs: [
          'Search queries, support questions, and drop-off points are free product research. Feed them back into planning so the next release fixes what real people struggle with.',
        ],
      },
    ],
  },
  {
    slug: 'building-useful-platforms',
    title: 'Building platforms people can actually use',
    category: 'Software Development',
    date: 'Editorial draft',
    excerpt: 'Practical principles for turning complex requirements into coherent user experiences.',
    body: 'Start with the people using the product and the decisions they need to make. Design for clarity, protect data, and make complex workflows feel simple. Iterate with real feedback instead of relying only on assumptions.',
    sections: [
      {
        heading: 'Start with the decisions people make',
        paragraphs: [
          'Start with the people using the product and the decisions they need to make. Every screen should help with one of those decisions.',
        ],
      },
      {
        heading: 'Make complex workflows feel simple',
        paragraphs: [
          'Break long processes into clear steps, show progress, and keep the next action obvious. Design for clarity, and protect data at every step.',
        ],
      },
      {
        heading: 'Iterate with real feedback',
        paragraphs: [
          'Ship early, watch how people actually use the product, and adjust. Real feedback beats assumptions every time.',
        ],
      },
    ],
  },
  {
    slug: 'marketing-with-intention',
    title: 'Marketing with intention, not just impressions',
    category: 'Marketing',
    date: 'Editorial draft',
    excerpt: 'Why useful content, strong calls to action, and thoughtful follow-up matter.',
    body: 'Audience growth is meaningful when it contributes to trust and outcomes. Educational content, clear calls to action, lead nurturing, and continuous measurement help teams connect attention to real business progress.',
    sections: [
      {
        heading: 'Attention is not the goal',
        paragraphs: [
          'Audience growth is meaningful when it contributes to trust and outcomes. Reach only counts if it leads somewhere.',
        ],
      },
      {
        heading: 'Educate first, then ask',
        paragraphs: [
          'Educational content earns the right to ask for action. Pair it with one clear call to action so readers know what to do next.',
        ],
      },
      {
        heading: 'Follow up and measure',
        paragraphs: [
          'Lead nurturing and continuous measurement help teams connect attention to real business progress.',
        ],
      },
    ],
  },
];

/** Estimated reading time in minutes. */
export function readTime(post: BlogPost): number {
  const text = post.sections
    ? post.sections.map(s => `${s.heading} ${s.paragraphs.join(' ')}`).join(' ')
    : post.body;
  return Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length / 200));
}

export function sectionId(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Sections to render. Falls back to a single section built from `body`. */
export function getSections(post: BlogPost): BlogSection[] {
  return post.sections?.length ? post.sections : [{heading: 'Overview', paragraphs: [post.body]}];
}