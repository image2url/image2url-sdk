import { Image2UrlError, asImage2UrlError } from "../errors";
import type { InternalUploadOptions, UploadResult } from "../types";

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true },
      );
    }
  });

const parsePayload = (raw: string): UploadResult => {
  try {
    const json = JSON.parse(raw);
    const url = json?.url ?? json?.data?.url ?? json?.link;
    if (!url) throw new Error("Missing url in response");
    return { url };
  } catch (err) {
    throw new Image2UrlError("Failed to parse upload response", "SERVER_ERROR", err);
  }
};

const uploadOnce = ({
  file,
  endpoint,
  headers,
  fieldName,
  signal,
  onProgress,
}: {
  file: File;
  endpoint: string;
  headers?: Record<string, string>;
  fieldName: string;
  signal: AbortSignal;
  onProgress?: (value: number) => void;
}) =>
  new Promise<UploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);

    if (headers) {
      Object.entries(headers).forEach(([key, value]) => {
        xhr.setRequestHeader(key, value);
      });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(parsePayload(xhr.responseText));
        } catch (err) {
          reject(err);
        }
      } else {
        reject(new Image2UrlError(`Upload failed with ${xhr.status}`, "SERVER_ERROR"));
      }
    };

    xhr.onerror = () => {
      reject(new Image2UrlError("Network error during upload", "NETWORK_ERROR"));
    };
    xhr.onabort = () => {
      reject(new Image2UrlError("Upload aborted", "ABORTED"));
    };

    signal.addEventListener(
      "abort",
      () => {
        xhr.abort();
      },
      { once: true },
    );

    const formData = new FormData();
    formData.append(fieldName, file, file.name);
    xhr.send(formData);
  });

export const uploadWithRetry = async (
  file: File,
  opts: InternalUploadOptions,
  signal: AbortSignal,
  onProgress?: (value: number) => void,
): Promise<UploadResult> => {
  const attempts = Math.max(1, opts.retry.attempts ?? 3);
  const backoffMs = opts.retry.backoffMs ?? 500;
  let lastError: Image2UrlError | undefined;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await uploadOnce({
        file,
        endpoint: opts.endpoint,
        headers: opts.headers,
        fieldName: opts.uploadFieldName,
        signal,
        onProgress,
      });
    } catch (err) {
      const error = asImage2UrlError(err);
      if (error.code === "ABORTED") throw error;
      lastError = error;
      if (attempt === attempts) break;
      await sleep(backoffMs * 2 ** (attempt - 1), signal).catch((sleepErr) => {
        throw asImage2UrlError(sleepErr);
      });
    }
  }

  throw new Image2UrlError(lastError?.message ?? "Retries exhausted", "RETRY_EXHAUSTED", lastError);
};
