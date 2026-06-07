import React from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'purple' | 'pink';
  size?: 'sm' | 'md' | 'lg';
  outline?: boolean;
  pill?: boolean;
  uppercase?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  outline = false,
  pill = false,
  uppercase = true,
  className = '',
}) => {
  const baseStyles = "inline-flex items-center justify-center font-semibold transition-all duration-200";
  
  const variants = outline ? {
    default: "border-2 border-gray-300 text-gray-700 bg-white hover:bg-gray-50",
    success: "border-2 border-green-500 text-green-700 bg-white hover:bg-green-50",
    error: "border-2 border-red-500 text-red-700 bg-white hover:bg-red-50",
    warning: "border-2 border-yellow-500 text-yellow-700 bg-white hover:bg-yellow-50",
    info: "border-2 border-blue-500 text-blue-700 bg-white hover:bg-blue-50",
    purple: "border-2 border-purple-500 text-purple-700 bg-white hover:bg-purple-50",
    pink: "border-2 border-pink-500 text-pink-700 bg-white hover:bg-pink-50",
  } : {
    default: "bg-gray-100 text-gray-700 hover:bg-gray-200",
    success: "bg-green-100 text-green-800 hover:bg-green-200",
    error: "bg-red-100 text-red-800 hover:bg-red-200",
    warning: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
    info: "bg-blue-100 text-blue-800 hover:bg-blue-200",
    purple: "bg-purple-100 text-purple-800 hover:bg-purple-200",
    pink: "bg-pink-100 text-pink-800 hover:bg-pink-200",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-1.5 text-base",
  };

  const roundedStyles = pill ? "rounded-full" : "rounded";
  const textTransform = uppercase ? "uppercase tracking-wider" : "";

  return (
    <span
      className={cn(baseStyles, variants[variant], sizes[size], roundedStyles, textTransform, className)}
    >
      {children}
    </span>
  );
};

