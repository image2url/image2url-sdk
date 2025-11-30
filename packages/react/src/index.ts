import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Image2UrlError, asImage2UrlError } from "./errors";
import type {
  InternalUploadOptions,
  LimitsConfig,
  OptimizationConfig,
  RetryConfig,
  UploadResult,
  UseImageUploadOptions,
  UseImageUploadReturn,
} from "./types";
import { optimizeImage } from "./utils/optimize";
import { uploadWithRetry } from "./utils/upload";
import { DEFAULT_ALLOWED_TYPES, validateFile } from "./utils/validate";

const DEFAULT_ENDPOINT = "/api/image2url";
const DEFAULT_UPLOAD_FIELD = "file";
const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024;
const DEFAULT_LIMITS: LimitsConfig = {
  allowedTypes: DEFAULT_ALLOWED_TYPES,
};
const DEFAULT_OPTIMIZATION: OptimizationConfig = {
  compress: true,
  stripExif: true,
  convertToWebP: false,
};
const DEFAULT_RETRY: RetryConfig = {
  attempts: 3,
  backoffMs: 500,
};

const mergeOptions = (
  base: UseImageUploadOptions,
  override?: Partial<UseImageUploadOptions>,
): InternalUploadOptions => ({
  ...base,
  ...override,
  preview: override?.preview ?? base.preview ?? true,
  limits: {
    ...DEFAULT_LIMITS,
    ...(base.limits ?? {}),
    ...(override?.limits ?? {}),
  },
  optimization: {
    ...DEFAULT_OPTIMIZATION,
    ...(base.optimization ?? {}),
    ...(override?.optimization ?? {}),
  },
  retry: {
    ...DEFAULT_RETRY,
    ...(base.retry ?? {}),
    ...(override?.retry ?? {}),
  },
  chunkSize: override?.chunkSize ?? base.chunkSize ?? DEFAULT_CHUNK_SIZE,
  endpoint: override?.endpoint ?? base.endpoint ?? DEFAULT_ENDPOINT,
  uploadFieldName: override?.uploadFieldName ?? base.uploadFieldName ?? DEFAULT_UPLOAD_FIELD,
});

const useIsMounted = () => {
  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );
  return mountedRef;
};

export function useImageUpload(defaultOptions: UseImageUploadOptions = {}): UseImageUploadReturn {
  const mergedDefaults = useMemo<UseImageUploadOptions>(
    () => ({
      preview: true,
      ...defaultOptions,
      limits: { ...DEFAULT_LIMITS, ...(defaultOptions.limits ?? {}) },
      optimization: { ...DEFAULT_OPTIMIZATION, ...(defaultOptions.optimization ?? {}) },
      retry: { ...DEFAULT_RETRY, ...(defaultOptions.retry ?? {}) },
      endpoint: defaultOptions.endpoint ?? DEFAULT_ENDPOINT,
      uploadFieldName: defaultOptions.uploadFieldName ?? DEFAULT_UPLOAD_FIELD,
      chunkSize: defaultOptions.chunkSize ?? DEFAULT_CHUNK_SIZE,
    }),
    [defaultOptions],
  );

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [url, setUrl] = useState<string | undefined>();
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [error, setError] = useState<Image2UrlError | undefined>();

  const abortRef = useRef<AbortController | null>(null);
  const previewRef = useRef<string | undefined>();
  const mountedRef = useIsMounted();

  const revokePreview = useCallback(() => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = undefined;
      if (mountedRef.current) setPreviewUrl(undefined);
    }
  }, [mountedRef]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    revokePreview();
    if (!mountedRef.current) return;
    setIsUploading(false);
    setProgress(0);
    setUrl(undefined);
    setError(undefined);
  }, [mountedRef, revokePreview]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      revokePreview();
    },
    [revokePreview],
  );

  const upload = useCallback(
    async (input: File | Blob, override?: Partial<UseImageUploadOptions>) => {
      const file = input instanceof File ? input : new File([input], "upload");
      const opts = mergeOptions(mergedDefaults, override);
      const controller = new AbortController();
      abortRef.current = controller;

      if (mountedRef.current) {
        setIsUploading(true);
        setProgress(0);
        setError(undefined);
      }

      try {
        const info = await validateFile(file, opts.limits);
        if (opts.preview) {
          const localPreview = URL.createObjectURL(file);
          revokePreview();
          previewRef.current = localPreview;
          if (mountedRef.current) setPreviewUrl(localPreview);
        }

        const optimized = await optimizeImage(file, info, opts.optimization);
        const result = await uploadWithRetry(optimized.file, opts, controller.signal, (value) => {
          if (mountedRef.current) setProgress(value);
        });

        const uploadResult: UploadResult = {
          ...result,
          previewUrl: previewRef.current,
          width: optimized.width,
          height: optimized.height,
        };

        if (mountedRef.current) {
          setUrl(uploadResult.url);
          setProgress(100);
        }
        opts.onSuccess?.(uploadResult.url);
        return uploadResult;
      } catch (err) {
        const normalized = asImage2UrlError(err);
        if (mountedRef.current) {
          setError(normalized);
          setIsUploading(false);
        }
        opts.onError?.(normalized);
        throw normalized;
      } finally {
        if (mountedRef.current) setIsUploading(false);
        abortRef.current = null;
      }
    },
    [mergedDefaults, mountedRef, revokePreview],
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (mountedRef.current) {
      setIsUploading(false);
      setProgress(0);
      setError(new Image2UrlError("Upload aborted", "ABORTED"));
    }
  }, [mountedRef]);

  return {
    upload,
    abort,
    reset,
    revokePreview,
    isUploading,
    progress,
    url,
    previewUrl,
    error,
  };
}

export * from "./errors";
export * from "./types";
