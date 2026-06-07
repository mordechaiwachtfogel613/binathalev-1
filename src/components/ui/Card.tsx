import React from 'react';
import { cn } from '@/utils/cn';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={cn('bg-white border-2 border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow', className)}>
    {children}
  </div>
);
