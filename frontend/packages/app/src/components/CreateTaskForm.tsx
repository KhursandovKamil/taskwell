import { useForm } from '@ui';
import { Button, InputText, TextArea } from '@ui';

/**
 * Shape of the create-task form values.
 */
export type CreateTaskValues = {
  name: string;
  description: string;
  checklistItems: string[];
};

export type CreateTaskFormProps = {
  /** Called with the form values when the user submits a valid form. */
  onSubmit: (values: CreateTaskValues) => void | Promise<void>;
  /** Optional server-side error to display above the form. */
  submitError?: string | null;
};

/**
 * Field-level validator: a field is required when its trimmed value is empty.
 * Returns `undefined` when valid, an error message otherwise.
 */
const required = (props: { value: unknown }) => {
  const text = props.value == null ? '' : String(props.value);
  return text.trim() === '' ? 'Name is required' : undefined;
};

/**
 * Molecule: create-task form.
 *
 * TanStack Form owns all form state (name, description, checklist items).
 * The required name field is validated on change and blur so the error shows
 * before the user submits; submitting an invalid form is blocked client-side
 * by `form.state.canSubmit` and by TanStack Form's own submit validation.
 */
export const CreateTaskForm = ({ onSubmit, submitError }: CreateTaskFormProps) => {
  const form = useForm({
    defaultValues: { name: '', description: '', checklistItems: [''] },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  return (
    <form noValidate className="space-y-5">
      {submitError ? (
        <p className="text-sm text-red-600" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="space-y-2">
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Name <span className="text-red-500" aria-hidden="true">*</span>
        </label>
        <form.Field name="name" validators={{ onChange: required, onBlur: required }}>
          {(field) => (
            <>
              <InputText
                id="name"
                value={field.state.value}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(event.target.value)
                }
                onBlur={field.handleBlur}
                placeholder="Task name"
                aria-invalid={field.state.meta.errors.length > 0}
              />
              {field.state.meta.errors.map((error, index) => (
                <p key={index} className="mt-1 text-sm text-red-600" aria-live="polite">
                  {error}
                </p>
              ))}
            </>
          )}
        </form.Field>
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          Description
        </label>
        <form.Field name="description">
          {(field) => (
            <TextArea
              id="description"
              value={field.state.value}
              onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                field.handleChange(event.target.value)
              }
              onBlur={field.handleBlur}
              rows={4}
              placeholder="Optional description"
            />
          )}
        </form.Field>
        <p className="text-xs text-gray-500">Optional.</p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline gap-2">
          <label className="text-sm font-medium text-gray-700">Checklist items</label>
          <p className="text-xs text-gray-500">Add steps, then remove the ones you do not need.</p>
        </div>
        <form.Field name="checklistItems" mode="array">
          {(field) => (
            <div className="space-y-2">
              {field.state.value.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <InputText
                    value={item}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      field.replaceValue(index, event.target.value)
                    }
                    placeholder={`Item ${index + 1}`}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => field.removeValue(index)}
                    disabled={field.state.value.length <= 1}
                    aria-label={`Remove checklist item ${index + 1}`}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => field.pushValue('')}
              >
                Add item
              </Button>
            </div>
          )}
        </form.Field>
      </div>

      <div className="pt-2 flex items-center gap-3">
        <Button
          type="button"
          variant="primary"
          onClick={() => form.handleSubmit()}
          disabled={!form.state.canSubmit || form.state.isSubmitting}
        >
          {form.state.isSubmitting ? 'Creating…' : 'Create task'}
        </Button>
        <p className="text-xs text-gray-500">
          Required fields are marked with an asterisk.
        </p>
      </div>
    </form>
  );
};

CreateTaskForm.displayName = 'CreateTaskForm';
