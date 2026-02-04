import React from 'react';

const LoadingSpinner = ({ size = 'md', message = 'Loading...' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3'
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="relative">
        <div
          className={`${sizeClasses[size]} border-muted-foreground/20 border-t-primary rounded-full animate-spin`}
        />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary/30 animate-spin animation-delay-150" />
      </div>
      {message && (
        <p className="mt-4 text-muted-foreground text-sm font-medium">{message}</p>
      )}
    </div>
  );
};

export default LoadingSpinner;