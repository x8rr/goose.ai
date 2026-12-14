import GooseLogo from './GooseLogo';

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center mt-[calc(30vh-96px)] max-md:mt-0 max-md:flex-1 max-md:justify-end mb-6 max-md:mb-4">
      <GooseLogo size={120} className="max-md:w-[112px] max-md:h-[112px]" />
      <h1 className="text-lg font-bold text-text-tertiary mt-2 -tracking-[0.01em]">
        Goose.ai
      </h1>
    </div>
  );
}
