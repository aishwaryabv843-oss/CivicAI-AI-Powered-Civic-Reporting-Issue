import React from 'react';

export default function Pagination({ page, pages, onPageChange, className = '' }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  const btn = (label, target, disabled) => (
    <button key={label} onClick={() => !disabled && onPageChange(target)} disabled={disabled}
      className={`px-3 py-1 rounded border text-sm transition-colors
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}
        ${target === page ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white'}`}>
      {label}
    </button>
  );
  return (
    <div className={`flex items-center justify-center gap-1 mt-4 flex-wrap ${className}`}>
      {btn('«', 1, page === 1)}
      {btn('‹', page - 1, page === 1)}
      {nums.map(n => btn(n, n, false))}
      {btn('›', page + 1, page === pages)}
      {btn('»', pages, page === pages)}
    </div>
  );
}
