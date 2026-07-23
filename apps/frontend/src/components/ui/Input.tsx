import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  required,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="mono block text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        className={`mono w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent bg-white transition-colors ${
          error ? 'border-rose-300 bg-rose-50' : 'border-zinc-300'
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="mono text-xs text-rose-600 mt-1">{error}</p>
      )}
    </div>
  );
};
