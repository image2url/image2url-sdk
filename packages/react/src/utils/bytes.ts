const UNIT_MAP: Record<string, number> = {
  b: 1,
  kb: 1024,
  mb: 1024 * 1024,
  gb: 1024 * 1024 * 1024,
};

export const toBytes = (value?: string | number) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "number") return value;
  const match = `${value}`.trim().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i);
  if (!match) return undefined;
  const [, num, unitRaw] = match;
  const unit = unitRaw?.toLowerCase() ?? "b";
  const multiplier = UNIT_MAP[unit] ?? 1;
  return Math.round(parseFloat(num) * multiplier);
};
