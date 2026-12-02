import {
  Form as BootstrapForm,
  FormGroup,
  FormLabel,
  FormControl,
  FormText,
} from 'react-bootstrap';

export interface FormFieldProps {
  id: string;
  label?: string;
  helperText?: string;
  children?: React.ReactNode;
  className?: string;
}

const FormField = ({
  id,
  label,
  helperText,
  children,
  className,
}: FormFieldProps) => (
  <FormGroup
    controlId={id}
    className={className}
  >
    {label ? <FormLabel htmlFor={id}>{label}</FormLabel> : null}
    {children}
    {helperText ? (
      <FormText className="text-muted">{helperText}</FormText>
    ) : null}
  </FormGroup>
);

FormField.displayName = 'Form.Field';

const Form = Object.assign(BootstrapForm, {
  Field: FormField,
}) as typeof BootstrapForm & {
  Field: typeof FormField;
};

export { Form };
