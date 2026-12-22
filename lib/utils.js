import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Keep existing utilities for backward compatibility
export * from './utils/dateUtils';
export * from './utils/styleUtils';
export * from './utils/dataFetching';
