import { NextRequest, NextResponse } from "next/server";
import { asUploadError, UploadError } from "./errors";
import type { CreateUploadHandlerOptions, UpstreamResponse } from "./types";

const UNIT_MAP: Record<string, number> = {
  b: 1,
  kb: 1024,
  mb: 1024 * 1024,
  gb: 1024 * 1024 * 1024,
};

const toBytes = (value?: string | number) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "number") return value;
  const match = `${value}`.trim().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i);
  if (!match) return undefined;
  const [, num, unitRaw] = match;
  const unit = unitRaw?.toLowerCase() ?? "b";
  const multiplier = UNIT_MAP[unit] ?? 1;
  return Math.round(parseFloat(num) * multiplier);
};

const defaultUploadUrl =
  process.env.IMAGE2URL_UPLOAD_URL ||
  `${(process.env.IMAGE2URL_BASE_URL || "https://www.image2url.com").replace(/\/+$/, "")}${process.env.IMAGE2URL_UPLOAD_PATH || "/api/upload"}`;

const resolveUploadUrl = (opts: CreateUploadHandlerOptions) => opts.uploadUrl || defaultUploadUrl;

const buildCorsHeaders = (origin: string | null, opts: CreateUploadHandlerOptions) => {
  if (!opts.allowCors) return undefined;
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Requested-With",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else {
    headers["Access-Control-Allow-Origin"] = "*";
  }
  return headers;
};

const ensureAllowedDomain = (origin: string | null, allowed?: string[]) => {
  if (!allowed || allowed.length === 0 || !origin) return;
  try {
    const hostname = new URL(origin).hostname;
    const permitted = allowed.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
    if (!permitted) {
      throw new UploadError("Origin not allowed", "FORBIDDEN", 403);
    }
  } catch {
    throw new UploadError("Invalid origin", "FORBIDDEN", 403);
  }
};

const pickUrl = (payload: UpstreamResponse) => payload?.url ?? payload?.data?.url ?? payload?.link;

export const createUploadHandler = (options: CreateUploadHandlerOptions = {}) => {
  const opts: CreateUploadHandlerOptions = {
    allowCors: false,
    timeoutMs: 20_000,
    ...options,
  };

  return async (req: NextRequest) => {
    const origin = req.headers.get("origin");
    const corsHeaders = buildCorsHeaders(origin, opts);

    if (req.method === "OPTIONS") {
      return new NextResponse(null, { status: 204, headers: corsHeaders });
    }

    if (req.method !== "POST") {
      return NextResponse.json({ error: "METHOD_NOT_ALLOWED" }, { status: 405, headers: corsHeaders });
    }

    try {
      ensureAllowedDomain(origin, opts.allowedDomains);
      if (opts.auth) await opts.auth(req);

      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        throw new UploadError("File is required", "VALIDATION_FAILED", 400);
      }

      if (!file.type.startsWith("image/")) {
        throw new UploadError("Only image uploads are allowed", "TYPE_NOT_ALLOWED", 415);
      }

      const maxBytes = toBytes(opts.maxUploadSize ?? process.env.IMAGE2URL_MAX_BYTES);
      if (maxBytes && file.size > maxBytes) {
        throw new UploadError("File is too large", "SIZE_EXCEEDED", 413);
      }

      const uploadUrl = resolveUploadUrl(opts);
      const upstreamForm = new FormData();
      upstreamForm.set("file", file, file.name);

      const headers: Record<string, string> = {
        ...(opts.headers ?? {}),
      };
      if (opts.apiKey) headers["x-api-key"] = opts.apiKey;

      const signal = opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined;
      const res = await fetch(uploadUrl, {
        method: "POST",
        body: upstreamForm,
        headers,
        signal,
      });

      const payload: UpstreamResponse = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = payload?.["message"] || `Upstream error ${res.status}`;
        throw new UploadError(message as string, "SERVER_ERROR", res.status);
      }

      const url = pickUrl(payload);
      if (!url) {
        throw new UploadError("Missing url in upstream response", "SERVER_ERROR", 502);
      }

      return NextResponse.json(
        { url, upstream: payload },
        {
          status: 200,
          headers: corsHeaders,
        },
      );
    } catch (err) {
      const error = asUploadError(err);
      if (opts.debug) {
        console.error("[image2url] upload failed", error);
      }
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.status ?? 500, headers: corsHeaders },
      );
    }
  };
};

export type { CreateUploadHandlerOptions, UpstreamResponse } from "./types";
export { UploadError } from "./errors";
