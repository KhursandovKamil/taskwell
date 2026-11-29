import { Form as BootstrapForm, FormGroup, FormLabel, FormControl, FormText } from 'react-bootstrap';

export interface FormFieldProps {
  id: string;
  label?: string;
  helperText?: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Molecule: form field (label + control + helper text).
 */
const FormField = ({ id, label, helperText, children, className }: FormFieldProps) => (
  <FormGroup controlId={id} className={className}>
    {label ? <FormLabel htmlFor={id}>{label}</FormLabel> : null}
    {children}
    {helperText ? <FormText className="text-muted">{helperText}</FormText> : null}
  </FormGroup>
);
FormField.displayName = 'Form.Field';

/**
 * Molecule: form, with Form.Field attached as `Form.Field` so consumers write
 * `<Form><Form.Field .../></Form>`.
 */
const Form = Object.assign(BootstrapForm, { Field: FormField }) as typeof BootstrapForm & {
  Field: typeof FormField;
};

export { Form };
