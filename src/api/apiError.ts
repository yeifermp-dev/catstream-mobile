export class ApiError extends Error {
  readonly status: number;
  readonly path: string;
  readonly method: string;

  constructor(status: number, path: string, method = 'GET') {
    super(`${method} ${path} failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
    this.method = method;
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
