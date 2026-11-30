import type { ReactNode } from 'react';

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

const TAG_FOR_SIZE: Record<1 | 2 | 3 | 4 | 5 | 6, HeadingTag> = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
};

export interface HeaderProps {
  size: 1 | 2 | 3 | 4 | 5 | 6;
  children: ReactNode;
  className?: string;
}

export const Header = ({ size, children, className }: HeaderProps) => {
  const Tag = TAG_FOR_SIZE[size];
  return <Tag className={className}>{children}</Tag>;
};

Header.displayName = 'Header';
