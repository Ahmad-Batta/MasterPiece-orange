const palette = {
  success: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
  warning: 'border-[#E6D7C8] bg-[#F5EFEA] text-[#8E6B4D]',
  error: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  neutral: 'border-[#E5E2D9] bg-[#FAF9F5] text-[#1C221E]/70',
};

export default function StatusPill({ tone = 'neutral', children }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${palette[tone] ?? palette.neutral}`}>{children}</span>;
}
