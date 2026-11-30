export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export function messagePublic(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  return "Une erreur est survenue. Réessayez dans un instant.";
}
