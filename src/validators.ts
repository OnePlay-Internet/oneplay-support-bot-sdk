import type { Validator } from "./types";

export const builtinValidators: Record<string, Validator> = {
  email: (value, { labels }) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : labels.invalidEmail),
  phone: (value, { labels }) => (/^\+?[\d\s\-()]{7,15}$/.test(value) ? null : labels.invalidPhone),
  orderId: (value, { labels }) => (value.trim().length >= 3 ? null : labels.invalidOrderId)
};
