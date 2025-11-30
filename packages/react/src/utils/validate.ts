import { Image2UrlError } from "../errors";
import type { LimitsConfig } from "../types";
import { toBytes } from "./bytes";

export const DEFAULT_ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export type ImageInfo = {
  width: number;
  height: number;
};

export const readImageDimensions = (file: File | Blob): Promise<ImageInfo> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

export const validateFile = async (file: File, limits: LimitsConfig): Promise<ImageInfo> => {
  const allowedTypes = limits.allowedTypes?.length ? limits.allowedTypes : DEFAULT_ALLOWED_TYPES;
  if (file.type && !allowedTypes.includes(file.type)) {
    throw new Image2UrlError("File type not allowed", "TYPE_NOT_ALLOWED");
  }

  const maxBytes = toBytes(limits.maxSize);
  if (maxBytes && file.size > maxBytes) {
    throw new Image2UrlError("File size exceeds limit", "SIZE_EXCEEDED");
  }

  const info = await readImageDimensions(file);
  if (limits.maxWidth && info.width > limits.maxWidth) {
    throw new Image2UrlError("Image width exceeds limit", "DIMENSION_EXCEEDED");
  }
  if (limits.maxHeight && info.height > limits.maxHeight) {
    throw new Image2UrlError("Image height exceeds limit", "DIMENSION_EXCEEDED");
  }
  return info;
};
