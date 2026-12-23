export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="aurora-blob-1 absolute -top-28 -left-24 h-96 w-96 rounded-full bg-indigo-400/35 blur-3xl dark:bg-indigo-500/20" />
      <div className="aurora-blob-2 absolute top-1/4 -right-24 h-[26rem] w-[26rem] rounded-full bg-violet-400/30 blur-3xl dark:bg-violet-500/20" />
      <div className="aurora-blob-3 absolute -bottom-28 left-1/3 h-80 w-80 rounded-full bg-cyan-400/25 blur-3xl dark:bg-cyan-500/15" />
    </div>
  );
}
