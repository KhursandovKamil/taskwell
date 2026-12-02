import type { TaskStatus } from '@modules/tasks/_types';
import { statusMap } from '../_consts/statusMap';

export function statusLabel(status: string): string {
  const entry = statusMap[status as keyof typeof statusMap];

  return entry ? entry.label : status;
}

export function statusVariant(
  status: string,
): 'primary' | 'success' | 'secondary' {
  const entry = statusMap[status as keyof typeof statusMap];

  return entry ? entry.variant : 'secondary';
}

export function statusIcon(status: string): string {
  const entry = statusMap[status as keyof typeof statusMap];

  return entry ? entry.icon : 'circle';
}
