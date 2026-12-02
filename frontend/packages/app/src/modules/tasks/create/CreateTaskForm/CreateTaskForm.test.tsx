import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { CreateTaskForm } from './CreateTaskForm';
import type { CreateTaskValues } from './CreateTaskForm';

const mockFieldRender = jest.fn(({ children, name, mode }: any) => {
  const mockField = {
    state: {
      value: name === 'checklistItems' ? [''] : '',
      meta: { errors: [] },
    },
    handleChange: jest.fn(),
    handleBlur: jest.fn(),
    replaceValue: jest.fn(),
    removeValue: jest.fn(),
    pushValue: jest.fn(),
  };
  return children(mockField);
});

jest.mock('@taskwell/ui', () => ({
  useForm: jest.fn((config) => ({
    Field: mockFieldRender,
    handleSubmit: jest.fn(() => {
      if (config?.onSubmit) {
        config.onSubmit({
          value: {
            name: '',
            description: '',
            checklistItems: [''],
            status: '',
          },
        });
      }
    }),
    state: { canSubmit: true, isSubmitting: false },
  })),
  Button: jest.fn(({ children, onClick, ...props }: any) => (
    <button
      data-testid="mock-button"
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
  InputText: jest.fn(({ ...props }: any) => (
    <input
      data-testid="mock-inputtext"
      {...props}
    />
  )),
  TextArea: jest.fn(({ ...props }: any) => (
    <textarea
      data-testid="mock-textarea"
      {...props}
    />
  )),
}));

jest.mock('@modules/tasks/_ui/StatusBadge', () => ({
  StatusBadge: jest.fn(({ status }: { status: string }) => (
    <span data-testid="mock-status-badge">{status}</span>
  )),
}));

const makeStore = () => {
  const state: any = {};
  return configureStore({ reducer: () => state } as any);
};

const defaultProps: any = {
  onSubmit: jest.fn(),
};

describe('CreateTaskForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFieldRender.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders form with name label and input', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm {...defaultProps} />
      </Provider>,
    );
    expect(screen.getByLabelText(/Name/)).not.toBeNull();
    expect(screen.getByPlaceholderText('Task name')).not.toBeNull();
  });

  it('renders description textarea', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm {...defaultProps} />
      </Provider>,
    );
    expect(screen.getByLabelText(/Description/)).not.toBeNull();
    expect(screen.getByPlaceholderText('Optional description')).not.toBeNull();
  });

  it('shows required asterisk on name field', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm {...defaultProps} />
      </Provider>,
    );
    expect(screen.getByText('*')).not.toBeNull();
  });

  it('renders submit button with default label', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm {...defaultProps} />
      </Provider>,
    );
    expect(screen.getByText('Create task')).not.toBeNull();
  });

  it('renders custom submit label when provided', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm
          {...defaultProps}
          submitLabel="Save changes"
        />
      </Provider>,
    );
    expect(screen.getByText('Save changes')).not.toBeNull();
  });

  it('shows submit error when provided', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm
          {...defaultProps}
          submitError="Failed to create task."
        />
      </Provider>,
    );
    expect(screen.getByText('Failed to create task.')).not.toBeNull();
  });

  it('renders status badge in edit mode when status is provided', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm
          {...defaultProps}
          status="TODO"
        />
      </Provider>,
    );
    expect(screen.getByTestId('mock-status-badge')).not.toBeNull();
    expect(screen.getByText('Cannot be changed.')).not.toBeNull();
  });

  it('calls onSubmit with form values when submit button is clicked', () => {
    const onSubmit = jest.fn();
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm onSubmit={onSubmit} />
      </Provider>,
    );
    const nameInput = screen.getByPlaceholderText('Task name');
    fireEvent.change(nameInput, { target: { value: 'New Task' } });
    fireEvent.click(screen.getByText('Create task'));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('shows "Required fields are marked with an asterisk" hint', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <CreateTaskForm {...defaultProps} />
      </Provider>,
    );
    expect(
      screen.getByText('Required fields are marked with an asterisk.'),
    ).not.toBeNull();
  });
});
