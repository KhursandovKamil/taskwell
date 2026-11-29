import { Badge, Icon } from '@taskwell/ui';

export function statusLabel(status: string): string {
  switch (status) {
    case 'TODO':
      return 'To do';
    case 'IN_PROGRESS':
      return 'In progress';
    case 'DONE':
      return 'Done';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return status;
  }
}

export function statusVariant(status: string): 'primary' | 'success' | 'secondary' {
  switch (status) {
    case 'TODO':
      return 'primary';
    case 'IN_PROGRESS':
      return 'secondary';
    case 'DONE':
      return 'success';
    case 'CANCELLED':
      return 'secondary';
    default:
      return 'secondary';
  }
}

export function statusIcon(status: string): string {
  switch (status) {
    case 'TODO':
      return 'circle';
    case 'IN_PROGRESS':
      return 'hourglass-split';
    case 'DONE':
      return 'check-circle';
    case 'CANCELLED':
      return 'x-circle';
    default:
      return 'circle';
  }
}

export interface StatusBadgeProps {
  status: string;
}

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const isAll = status === 'ALL';
  return (
    <Badge bg={isAll ? 'secondary' : statusVariant(status)}>
      {!isAll && (
        <Icon name={statusIcon(status)} size={12} className="mr-1" aria-hidden="true" />
      )}
      {isAll ? 'All statuses' : statusLabel(status)}
    </Badge>
  );
};
StatusBadge.displayName = 'StatusBadge';
