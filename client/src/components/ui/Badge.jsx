export default function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-paper-200 text-ink-700',
    critical: 'bg-[#b23a2e]/10 text-[#b23a2e] border border-[#b23a2e]/30',
    urgent: 'bg-[#b23a2e]/10 text-[#b23a2e] border border-[#b23a2e]/30',
    high: 'bg-[#d9772c]/10 text-[#d9772c] border border-[#d9772c]/30',
    medium: 'bg-[#c99a2e]/10 text-[#8a6a1c] border border-[#c99a2e]/30',
    low: 'bg-[#4d7a5a]/10 text-[#4d7a5a] border border-[#4d7a5a]/30',
    success: 'bg-[#3f7856]/10 text-[#3f7856] border border-[#3f7856]/30',
    info: 'bg-[#2f5f8a]/10 text-[#2f5f8a] border border-[#2f5f8a]/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium tracking-wide uppercase ${tones[tone] || tones.neutral} ${className}`}>
      {children}
    </span>
  );
}
