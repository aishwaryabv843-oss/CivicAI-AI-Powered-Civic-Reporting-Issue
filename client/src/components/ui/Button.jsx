const base = 'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed';

const variants = {
  primary: 'bg-ink-900 text-paper-50 hover:bg-ink-800',
  accent: 'bg-marigold-500 text-ink-950 hover:bg-marigold-400',
  outline: 'border border-ink-300 text-ink-800 hover:bg-paper-200',
  ghost: 'text-ink-700 hover:bg-paper-200',
  danger: 'bg-[#b23a2e] text-paper-50 hover:bg-[#963026]',
};

const sizes = {
  sm: 'text-sm px-3 py-1.5',
  md: 'text-sm px-4 py-2.5',
  lg: 'text-base px-6 py-3',
};

export default function Button({ variant = 'primary', size = 'md', className = '', ...props }) {
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
