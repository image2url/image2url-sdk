import { Image2UrlError } from "./errors";

export type UploadResult = {
  url: string;
  previewUrl?: string;
  width?: number;
  height?: number;
};

export type OptimizationConfig = {
  compress?: boolean;
  targetSize?: string;
  quality?: number;
  stripExif?: boolean;
  convertToWebP?: boolean;
};

export type LimitsConfig = {
  maxSize?: string;
  allowedTypes?: string[];
  maxWidth?: number;
  maxHeight?: number;
};

export type RetryConfig = {
  attempts?: number;
  backoffMs?: number;
};

export type UseImageUploadOptions = {
  preview?: boolean;
  limits?: LimitsConfig;
  optimization?: OptimizationConfig;
  retry?: RetryConfig;
  chunkSize?: number;
  endpoint?: string;
  headers?: Record<string, string>;
  uploadFieldName?: string;
  onSuccess?: (url: string) => void;
  onError?: (error: Image2UrlError) => void;
};

export type UseImageUploadReturn = {
  upload: (file: File | Blob, opts?: Partial<UseImageUploadOptions>) => Promise<UploadResult>;
  abort: () => void;
  reset: () => void;
  revokePreview: () => void;
  isUploading: boolean;
  progress: number;
  url?: string;
  previewUrl?: string;
  error?: Image2UrlError;
};

export type InternalUploadOptions = UseImageUploadOptions & {
  limits: LimitsConfig;
  optimization: OptimizationConfig;
  retry: RetryConfig;
  endpoint: string;
  uploadFieldName: string;
};
