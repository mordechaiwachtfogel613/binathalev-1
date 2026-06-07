import React, { forwardRef } from 'react';
import { Loader } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'gradient' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  className = '',
  disabled,
  ...props
}, ref) => {
  const baseStyles = "font-medium transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed text-center inline-flex items-center justify-center rounded-lg";

  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-md hover:shadow-xl hover:scale-105 transform",
    secondary: "border-2 border-blue-600 text-blue-600 bg-white hover:bg-blue-50 active:bg-blue-100 shadow-sm hover:shadow-md",
    tertiary: "text-blue-600 hover:underline decoration-2 underline-offset-4 hover:text-blue-700",
    gradient: "bg-gradient-to-r from-blue-600 via-purple-600 to-pink-500 text-white shadow-lg hover:shadow-2xl hover:scale-105 transform hover:from-blue-700 hover:via-purple-700 hover:to-pink-600",
    ghost: "text-gray-700 hover:bg-gray-100 active:bg-gray-200"
  };

  const sizes = {
    sm: "px-4 py-2 text-sm gap-1.5",
    md: "px-6 py-2.5 text-base gap-2",
    lg: "px-8 py-4 text-lg gap-2.5",
    xl: "px-10 py-5 text-xl gap-3"
  };

  const content = (
    <>
      {loading && (
        <Loader className="animate-spin" size={size === 'sm' ? 16 : size === 'lg' || size === 'xl' ? 24 : 20} />
      )}
      {!loading && icon && iconPosition === 'left' && (
        <span className="inline-flex">{icon}</span>
      )}
      {children}
      {!loading && icon && iconPosition === 'right' && (
        <span className="inline-flex">{icon}</span>
      )}
    </>
  );

  return (
    <button
      ref={ref}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {content}
    </button>
  );
});

Button.displayName = 'Button';

