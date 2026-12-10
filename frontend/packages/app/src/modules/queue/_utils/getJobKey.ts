import type { JobTarget } from '@modules/queue/_types';

export function getJobKey({ resource, jobType }: JobTarget): string {
  return `${resource}/${jobType}`;
}
