/** Snow lying along the top edge of a dark block (the footer), with a few icicles. */
export function SnowCap() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 28"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-5 w-full select-none sm:h-6"
    >
      <path
        fill="#ffffff"
        d="M0 0 H1200 V10 C1170 16 1150 9 1120 13 C1090 18 1060 8 1030 12 C1000 17 975 9 945 12 C915 16 890 8 860 13 C830 18 800 9 770 12 C740 15 715 8 685 13 C655 18 625 9 595 12 C565 16 540 8 510 13 C480 18 450 9 420 12 C390 15 365 8 335 13 C305 18 275 9 245 12 C215 16 190 8 160 13 C130 18 100 9 70 12 C45 15 20 9 0 12 Z"
      />
      <path
        fill="#ffffff"
        opacity="0.9"
        d="M118 14 l4 12 l4 -12 Z M402 13 l3 9 l3 -9 Z M655 14 l4 13 l4 -13 Z M884 13 l3 8 l3 -8 Z M1068 14 l4 11 l4 -11 Z"
      />
    </svg>
  );
}
