import { apiClient } from '@api/client';
import type { JobDTO, JobFile, JobRequest } from '@modules/queue/_types';
import { parseFileName } from '@modules/queue/_utils';

const queueUrl = (resource: string) => `/api/${resource}/queue`;

export async function startJob(
  { resource, jobType, body }: JobRequest,
  signal: AbortSignal,
): Promise<string> {
  const response = await apiClient.post<{ jobId: string }>(
    `${queueUrl(resource)}/${jobType}`,
    body,
    { signal },
  );

  return response.data.jobId;
}

export async function fetchJob(
  resource: string,
  jobId: string,
  signal: AbortSignal,
): Promise<JobDTO> {
  const response = await apiClient.get<JobDTO>(
    `${queueUrl(resource)}/${jobId}`,
    { signal },
  );

  return response.data;
}

export async function fetchJobFile(
  resource: string,
  jobId: string,
  signal: AbortSignal,
): Promise<JobFile> {
  const response = await apiClient.get<Blob>(
    `${queueUrl(resource)}/${jobId}/file`,
    { responseType: 'blob', signal },
  );

  const fileName = parseFileName(
    String(response.headers['content-disposition'] ?? ''),
  );

  return {
    content: response.data,
    fileName: fileName ?? jobId,
  };
}
