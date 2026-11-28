export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
    /** Form field the error relates to (e.g. "email" for duplicates). */
    public field?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
