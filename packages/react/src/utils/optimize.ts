import { OptimizationConfig } from "../types";
import { toBytes } from "./bytes";
import { readImageDimensions } from "./validate";

const loadImage = (file: File | Blob) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to create blob from canvas"));
      },
      type,
      quality,
    );
  });

export const optimizeImage = async (
  file: File,
  info: { width: number; height: number },
  optimization: OptimizationConfig,
): Promise<{ file: File; width: number; height: number }> => {
  const compress = optimization.compress !== false;
  const convertToWebP = optimization.convertToWebP === true;
  const stripExif = optimization.stripExif !== false;
  const targetBytes = toBytes(optimization.targetSize);

  if (!compress && !convertToWebP && !targetBytes && stripExif === false) {
    return { file, width: info.width, height: info.height };
  }

  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = info.width;
  canvas.height = info.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context not available");
  ctx.drawImage(img, 0, 0, info.width, info.height);

  const desiredType = convertToWebP ? "image/webp" : file.type || "image/jpeg";

  let quality = typeof optimization.quality === "number" ? optimization.quality : 0.92;
  if (targetBytes && file.size > targetBytes) {
    const ratio = targetBytes / file.size;
    quality = Math.max(0.1, Math.min(quality, ratio));
  }
  if (!compress) quality = 1;

  const blob = await canvasToBlob(canvas, desiredType, quality);
  const nextName = convertToWebP ? file.name.replace(/\.[^.]+$/, ".webp") : file.name;
  const nextFile = new File([blob], nextName, { type: desiredType });
  const { width, height } = await readImageDimensions(nextFile);
  return { file: nextFile, width, height };
};
