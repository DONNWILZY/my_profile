//src\components\PostCover.tsx

import type {ReactNode} from 'react';
import type {BlogPost} from '../../blogData';

const covers = [
  'linear-gradient(135deg, var(--brand-primary), var(--brand-navy))',
  'linear-gradient(135deg, var(--brand-navy), var(--brand-primary))',
  'linear-gradient(135deg, var(--brand-accent), var(--brand-primary))',
];

type Props = {
  post: BlogPost;
  /** Position in the full posts list, so a post keeps the same cover when filtered. */
  index: number;
  className?: string;
  children?: ReactNode;
};

export default function PostCover({post, index, className = '', children}: Props) {
  return <div
    className={`relative overflow-hidden ${className}`}
    style={post.image ? undefined : {background: covers[index % covers.length]}}
  >
    {post.image
      ? <img src={post.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover"/>
      : <>
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{background: 'radial-gradient(circle at 82% 12%, rgb(var(--brand-accent-rgb) / .45), transparent 55%)'}}
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-8 right-2 select-none font-display text-[9rem] font-extrabold leading-none text-white/15"
        >{post.category.charAt(0)}</span>
      </>}
    {children}
  </div>;
}