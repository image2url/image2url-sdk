export type UploadErrorCode =
  | "TYPE_NOT_ALLOWED"
  | "SIZE_EXCEEDED"
  | "VALIDATION_FAILED"
  | "NETWORK_ERROR"
  | "SERVER_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN";

export class UploadError extends Error {
  code: UploadErrorCode;
  status: number;
  cause?: unknown;

  constructor(message: string, code: UploadErrorCode, status = 500, cause?: unknown) {
    super(message);
    this.name = "UploadError";
    this.code = code;
    this.status = status;
    this.cause = cause;
  }
}

export const asUploadError = (err: unknown): UploadError => {
  if (err instanceof UploadError) return err;
  const message = err instanceof Error ? err.message : "Unexpected error";
  return new UploadError(message, "SERVER_ERROR", 500, err);
};
