import { forwardRef } from 'react';

/**
 * Atom: multi-line text input. Uses Bootstrap's form-control styling.
 */
export type TextAreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'>;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>((props, ref) => (
  <textarea className="form-control" ref={ref} {...props} />
));
TextArea.displayName = 'TextArea';
