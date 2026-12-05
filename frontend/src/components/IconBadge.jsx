export default function IconBadge({ icon: Icon, tone = 'olive', large = false, compact = false }) {
  const color = tone === 'bronze' ? 'bg-[#A37E5E]/[0.12] text-[#A37E5E]' : 'bg-[#2B362E]/10 text-[#2B362E]';
  const size = compact ? 'h-9 w-9 rounded-xl' : large ? 'h-14 w-14 rounded-2xl' : 'h-12 w-12 rounded-2xl';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${size} ${color}`} aria-hidden="true">
      <Icon className={compact ? 'h-5 w-5' : large ? 'h-7 w-7' : 'h-6 w-6'} strokeWidth={1.75} />
    </span>
  );
}
