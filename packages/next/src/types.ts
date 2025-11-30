export type CreateUploadHandlerOptions = {
  apiKey?: string;
  uploadUrl?: string;
  maxUploadSize?: string | number;
  allowedDomains?: string[];
  allowCors?: boolean;
  timeoutMs?: number;
  headers?: Record<string, string>;
  auth?: (request: Request) => Promise<void> | void;
  debug?: boolean;
};

export type UpstreamResponse = {
  url?: string;
  data?: { url?: string };
  link?: string;
  [key: string]: unknown;
};
