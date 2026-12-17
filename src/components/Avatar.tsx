interface AvatarProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-10 h-10",
  md: "w-12 h-12",
  lg: "w-24 h-24",
};

const ICON_SIZE_CLASSES = {
  sm: "w-6 h-6",
  md: "w-7 h-7",
  lg: "w-14 h-14",
};

export function Avatar({ size = "sm", className = "" }: AvatarProps) {
  return (
    <div
      role="img"
      aria-label="Aamna default contact avatar"
      className={`${SIZE_CLASSES[size]} rounded-full bg-[#dfe5e7] text-[#ffffff] flex items-end justify-center overflow-hidden shrink-0 border border-black/5 select-none ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={`${ICON_SIZE_CLASSES[size]} text-[#9aa5ab] translate-y-[10%]`}
      >
        <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.87 0-7 2.24-7 5v1h14v-1c0-2.76-3.13-5-7-5z" />
      </svg>
    </div>
  );
}
