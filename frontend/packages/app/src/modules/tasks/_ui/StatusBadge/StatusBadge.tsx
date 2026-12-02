import { Badge, Icon } from '@taskwell/ui';
import type { StatusBadgeProps } from '../../_types';
import { statusLabel, statusVariant, statusIcon } from './_utils/statusHelpers';

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const isAll = status === 'ALL';

  return (
    <Badge bg={isAll ? 'secondary' : statusVariant(status)}>
      {!isAll && (
        <Icon
          name={statusIcon(status)}
          size={12}
          className="mr-1"
          aria-hidden="true"
        />
      )}
      {isAll ? 'All statuses' : statusLabel(status)}
    </Badge>
  );
};
StatusBadge.displayName = 'StatusBadge';
