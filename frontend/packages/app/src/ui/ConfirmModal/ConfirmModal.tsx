import { Button, Modal } from '@taskwell/ui';

export interface ConfirmModalProps {
  show: boolean;
  title: string;
  message: string;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal = ({
  show,
  title,
  message,
  confirmDisabled = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) => (
  <Modal
    show={show}
    onHide={onCancel}
  >
    <Modal.Header closeButton>
      <Modal.Title>{title}</Modal.Title>
    </Modal.Header>
    <Modal.Body>{message}</Modal.Body>
    <Modal.Footer>
      <Button
        variant="outline"
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button
        variant="outline"
        className="!text-[var(--ts-color-danger)] !border-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)]"
        onClick={onConfirm}
        disabled={confirmDisabled}
      >
        Delete
      </Button>
    </Modal.Footer>
  </Modal>
);
