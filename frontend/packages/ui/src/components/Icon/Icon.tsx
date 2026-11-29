export interface IconProps {
  /** Bootstrap Icons class name suffix, e.g. `list`, `plus`, `pencil`. */
  name: string;
  className?: string;
  size?: number;
  title?: string;
}

/**
 * Atom: Bootstrap Icons-based icon.
 */
export const Icon = ({ name, className, size = 16, title, ...rest }: IconProps) => (
  <span
    className={`bi bi-${name} ${className ?? ''}`}
    style={{ fontSize: size, lineHeight: 1 }}
    aria-hidden={!title}
    title={title}
    {...rest}
  />
);
Icon.displayName = 'Icon';
