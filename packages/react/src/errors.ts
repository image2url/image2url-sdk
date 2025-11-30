export type Image2UrlErrorCode =
  | "TYPE_NOT_ALLOWED"
  | "SIZE_EXCEEDED"
  | "DIMENSION_EXCEEDED"
  | "VALIDATION_FAILED"
  | "NETWORK_ERROR"
  | "RETRY_EXHAUSTED"
  | "SERVER_ERROR"
  | "ABORTED";

export class Image2UrlError extends Error {
  code: Image2UrlErrorCode;
  cause?: unknown;

  constructor(message: string, code: Image2UrlErrorCode, cause?: unknown) {
    super(message);
    this.name = "Image2UrlError";
    this.code = code;
    this.cause = cause;
  }
}

export const asImage2UrlError = (err: unknown, fallback: Image2UrlErrorCode = "SERVER_ERROR") => {
  if (err instanceof Image2UrlError) return err;
  if (err instanceof DOMException && err.name === "AbortError") {
    return new Image2UrlError("Upload aborted", "ABORTED", err);
  }
  const message = err instanceof Error ? err.message : "Unexpected error";
  return new Image2UrlError(message, fallback, err);
};
