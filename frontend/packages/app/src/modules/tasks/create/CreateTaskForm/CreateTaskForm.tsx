import { useForm } from '@taskwell/ui';
import { Button, InputText, TextArea } from '@taskwell/ui';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';

export type CreateTaskValues = {
  name: string;
  description: string;
  checklistItems: string[];
  status: string;
};

export type CreateTaskFormProps = {
  onSubmit: (values: CreateTaskValues) => void | Promise<void>;
  submitError?: string | null;

  initialValues?: CreateTaskValues;

  status?: string;

  submitLabel?: string;
};

const required = (props: { value: unknown }) => {
  const text = props.value == null ? '' : String(props.value);
  return text.trim() === '' ? 'Name is required' : undefined;
};

export const CreateTaskForm = ({
  onSubmit,
  submitError,
  initialValues,
  status,
  submitLabel = 'Create task',
}: CreateTaskFormProps) => {
  const form = useForm({
    defaultValues: {
      name: initialValues?.name ?? '',
      description: initialValues?.description ?? '',
      checklistItems: initialValues?.checklistItems ?? [''],
      status: status ?? '',
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  return (
    <form
      noValidate
      className="space-y-5"
    >
      {submitError ? (
        <p
          className="text-sm text-red-600"
          role="alert"
        >
          {submitError}
        </p>
      ) : null}

      <div className="space-y-2">
        <label
          htmlFor="name"
          className="block text-sm font-medium text-[var(--ts-color-text)]"
        >
          Name{' '}
          <span
            className="text-red-500"
            aria-hidden="true"
          >
            *
          </span>
        </label>
        <form.Field
          name="name"
          validators={{ onChange: required, onBlur: required }}
        >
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
                <p
                  key={index}
                  className="mt-1 text-sm text-red-600"
                  aria-live="polite"
                >
                  {error}
                </p>
              ))}
            </>
          )}
        </form.Field>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="description"
          className="block text-sm font-medium text-[var(--ts-color-text)]"
        >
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
        <p className="text-xs text-[var(--ts-color-text-muted)]">Optional.</p>
      </div>

      {status ? (
        <div className="space-y-2">
          <label
            htmlFor="status"
            className="block text-sm font-medium text-[var(--ts-color-text)]"
          >
            Status
          </label>
          <StatusBadge status={status} />
          <p className="text-xs text-[var(--ts-color-text-muted)]">
            Cannot be changed.
          </p>
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-baseline gap-2">
          <label className="text-sm font-medium text-[var(--ts-color-text)]">
            Checklist items
          </label>
          <p className="text-xs text-[var(--ts-color-text-muted)]">
            Add steps, then remove the ones you do not need.
          </p>
        </div>
        <form.Field
          name="checklistItems"
          mode="array"
        >
          {(field) => (
            <div className="space-y-2">
              {field.state.value.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2"
                >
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
          {form.state.isSubmitting ? 'Saving…' : submitLabel}
        </Button>
        <p className="text-xs text-[var(--ts-color-text-muted)]">
          Required fields are marked with an asterisk.
        </p>
      </div>
    </form>
  );
};

CreateTaskForm.displayName = 'CreateTaskForm';
