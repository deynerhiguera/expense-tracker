import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const base = 'inline-flex items-center justify-center gap-2 font-mono font-medium rounded-md transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border focus:outline-none focus:ring-2 focus:ring-offset-1';

  const variants = {
    primary:
      'text-white border-[color:var(--accent)] bg-[color:var(--accent)] hover:bg-[color:var(--accent-hover)] hover:border-[color:var(--accent-hover)] shadow-sm',
    secondary: 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800 hover:border-zinc-800',
    outline:
      'bg-white text-zinc-900 border-zinc-300 hover:bg-[color:var(--accent-soft)] hover:border-[color:var(--accent)] hover:text-[color:var(--accent-strong)]',
    danger: 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700',
    ghost: 'bg-transparent text-zinc-700 border-transparent hover:bg-zinc-100',
  };

  const focusRings: Record<typeof variant, string> = {
    primary: 'focus:ring-[color:var(--accent)]',
    secondary: 'focus:ring-zinc-500',
    outline: 'focus:ring-[color:var(--accent)]',
    danger: 'focus:ring-rose-500',
    ghost: 'focus:ring-zinc-400',
  };

  const sizes = {
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3.5 py-1.5 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${focusRings[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
