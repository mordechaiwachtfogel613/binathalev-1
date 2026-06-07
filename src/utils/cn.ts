import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges Tailwind class names safely.
 * Uses clsx for conditional logic and tailwind-merge to resolve conflicts.
 *
 * @example
 * cn('px-4 py-2', isActive && 'bg-gray-900', className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
