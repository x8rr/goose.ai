export default function GooseLogo({ size = 120, className = '' }: { size?: number; className?: string }) {
  return (
    <div
      className={`rounded-full bg-action-bg flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size * 0.6}
        height={size * 0.6}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Goose body */}
        <ellipse cx="32" cy="40" rx="16" ry="12" className="fill-accent" />
        {/* Goose neck */}
        <path
          d="M28 32C26 24 24 18 26 14C28 10 32 8 36 10C40 12 38 18 36 22C34 26 32 30 32 34"
          className="stroke-accent"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Goose head */}
        <circle cx="27" cy="12" r="6" className="fill-accent" />
        {/* Eye */}
        <circle cx="25" cy="11" r="1.5" className="fill-bg-primary" />
        {/* Beak */}
        <path
          d="M21 13L17 14.5L21 16"
          className="fill-[#f4a030]"
        />
        {/* Wing */}
        <path
          d="M36 36C40 34 44 36 44 40C44 44 40 44 38 42"
          className="fill-accent-hover"
          opacity="0.6"
        />
        {/* Feet */}
        <path d="M28 51L24 55M28 51L28 55M36 51L40 55M36 51L36 55" className="stroke-[#f4a030]" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
