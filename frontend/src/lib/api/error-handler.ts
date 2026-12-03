import type { ApiErrorPayload } from './types';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;
  readonly details?: string[];
  readonly correlationId?: string;

  constructor(params: {
    message: string;
    statusCode: number;
    errorCode?: string;
    details?: string[];
    correlationId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.errorCode = params.errorCode ?? 'API_ERROR';
    this.details = params.details;
    this.correlationId = params.correlationId;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError({
      message: 'Request was cancelled',
      statusCode: 0,
      errorCode: 'ABORTED',
    });
  }
  if (error instanceof Error) {
    return new ApiError({
      message: error.message || 'Unexpected network error',
      statusCode: 0,
      errorCode: 'NETWORK_ERROR',
    });
  }
  return new ApiError({
    message: 'An unexpected error occurred',
    statusCode: 500,
  });
}

export async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as Partial<ApiErrorPayload>;
    const message =
      body.details && body.details.length > 0
        ? body.details.join('; ')
        : body.message || response.statusText || 'Request failed';
    return new ApiError({
      message,
      statusCode: body.statusCode ?? response.status,
      errorCode: body.error ?? String(response.status),
      details: body.details,
      correlationId: body.correlationId,
    });
  } catch {
    return new ApiError({
      message: response.statusText || `HTTP ${response.status}`,
      statusCode: response.status,
      errorCode: String(response.status),
    });
  }
}
