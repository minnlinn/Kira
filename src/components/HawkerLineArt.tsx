import type {SVGProps} from 'react';

export function KiraDiaryLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="#2B2520"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* Tucked Paper Receipt behind Calculator */}
      <path d="M16 10 L18 4 L23 6 L28 4 L32 6 L33 13" fill="#FFFDF9" />
      <path d="M21 9 H29" strokeOpacity="0.55" />
      {/* Sketchy Hand-Drawn Calculator */}
      <rect x="8" y="12" width="26" height="31" rx="6" fill="#F4EDE2" />
      <rect x="12.5" y="16.5" width="17" height="6.5" rx="2" fill="#E5EEF6" stroke="#26466D" strokeWidth="1.6" />
      {/* Buttons */}
      <circle cx="15" cy="28" r="1.5" fill="#2B2520" stroke="none" />
      <circle cx="21" cy="28" r="1.5" fill="#2B2520" stroke="none" />
      <circle cx="27" cy="28" r="1.5" fill="#3B6B4C" stroke="none" />
      <circle cx="15" cy="34" r="1.5" fill="#2B2520" stroke="none" />
      <circle cx="21" cy="34" r="1.5" fill="#2B2520" stroke="none" />
      <path d="M13.5 38.5 H22" strokeWidth="2.2" />
      {/* Friendly Checkmark Seal */}
      <circle cx="34.5" cy="34.5" r="9" fill="#E5F2E8" stroke="#245536" strokeWidth="2" />
      <path d="M30.5 34.8 L33.3 37.5 L38.5 31.8" stroke="#245536" strokeWidth="2.2" />
    </svg>
  );
}

export function KopiCupSketch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 68 54"
      fill="none"
      stroke="#3A3028"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M26 14 C24 10, 28 7, 26 3" strokeOpacity="0.55" />
      <path d="M36 13 C34 9, 38 6, 36 2" strokeOpacity="0.55" />
      <path d="M17 20 H45 V31 C45 39, 39 43, 31 43 C23 43, 17 39, 17 31 V20 Z" fill="#FFFDF9" />
      <path d="M45 23 C51 23, 52 32, 45 33" />
      <ellipse cx="31" cy="20" rx="14" ry="3.2" fill="#DFCBB5" />
      {/* Kopitiam green flower motif */}
      <circle cx="31" cy="31" r="2.2" stroke="#3B6B4C" />
      <path d="M26 31 C28 28, 30 28, 31 31 C32 28, 34 28, 36 31" stroke="#3B6B4C" />
      <path d="M9 46 C18 49, 44 49, 53 46" />
    </svg>
  );
}

export function MamakStallSketch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 82"
      fill="none"
      stroke="#3A3028"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* Stall Awning */}
      <path d="M16 25 L26 11 H94 L104 25 Z" fill="#E7EFE6" />
      <path d="M16 25 C20 31, 28 31, 32 25 C36 31, 44 31, 48 25 C52 31, 60 31, 64 25 C68 31, 76 31, 80 25 C84 31, 92 31, 96 25 C99 29, 102 29, 104 25" />
      <path d="M24 30 V66 M96 30 V66" />
      <path d="M12 66 H108" />
      <rect x="34" y="47" width="52" height="19" rx="3" fill="#F4EDE2" />
      {/* Mini Kopi cup & receipt */}
      <path d="M44 38 H56 V44 C56 46, 53 47, 50 47 C47 47, 44 46, 44 44 V38 Z" fill="#FFFDF9" />
      <path d="M56 39 C59 39, 59 43, 56 43" />
      <path d="M68 34 H82 V47 H68 Z" fill="#FFFDF9" />
      <path d="M71 38 H79 M71 42 H77" strokeOpacity="0.55" />
      {/* Small side leaf accent */}
      <path d="M104 58 C108 54, 112 50, 113 45" stroke="#3B6B4C" />
      <path d="M108 53 C104 50, 106 46, 110 47" stroke="#3B6B4C" fill="#E5F2E8" />
    </svg>
  );
}

export function HawkerFoodSketch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="#3A3028"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* Plate */}
      <ellipse cx="32" cy="40" rx="22" ry="12" fill="#FFFDF9" />
      <ellipse cx="32" cy="39" rx="16" ry="8" fill="#F4EDE2" />
      {/* Noodles & prawn */}
      <path d="M22 38 C26 33, 32 33, 35 38 C38 42, 43 37, 41 34" />
      <path d="M25 41 C29 36, 36 37, 39 41" />
      <circle cx="24" cy="36" r="2.2" fill="#FDF0E6" stroke="#9A3424" />
      {/* Chopsticks */}
      <path d="M38 14 L49 34" />
      <path d="M43 13 L52 33" />
      {/* Small steam & leaf */}
      <path d="M24 22 C22 18, 26 15, 24 11" strokeOpacity="0.5" />
      <path d="M17 41 C13 38, 13 33, 18 33 C20 33, 20 38, 17 41 Z" fill="#E5F2E8" stroke="#3B6B4C" />
    </svg>
  );
}

export function WetMarketBasketSketch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="#3A3028"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M13 30 L51 30 L45 50 C44 52, 42 53, 39 53 L25 53 C22 53, 20 52, 19 50 Z" fill="#F4EDE2" />
      <path d="M11 30 H53" strokeWidth="1.8" />
      <path d="M21 30 C22 17, 42 17, 43 30" />
      <path d="M18 37 H46 M20 44 H44" strokeOpacity="0.45" />
      {/* Greens & handwritten bill slip */}
      <path d="M24 29 C22 22, 27 19, 30 27" stroke="#3B6B4C" fill="#E5F2E8" />
      <path d="M33 29 C35 21, 41 22, 38 29" stroke="#3B6B4C" fill="#E5F2E8" />
      <path d="M40 20 L50 17 L52 28 L42 30 Z" fill="#FFFDF9" stroke="#9A3424" />
    </svg>
  );
}

export function HandwrittenReceiptSketch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="#3A3028"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M16 12 L46 10 L49 52 L42 49 L36 53 L30 49 L24 53 L18 50 Z" fill="#FFFDF9" />
      <path d="M23 23 H40 M23 30 H37 M23 37 H34" strokeOpacity="0.55" />
      <path d="M39 7 C42 6, 44 9, 44 13 L45 25 C45 28, 40 28, 40 25 L39 13" stroke="#26466D" />
    </svg>
  );
}

export function FloralLeafAccent(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 32"
      fill="none"
      stroke="#3B6B4C"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 26 C16 20, 26 13, 38 6" strokeOpacity="0.65" />
      <path d="M17 19 C13 14, 15 9, 20 11 C22 12, 20 17, 17 19 Z" fill="#E5F2E8" />
      <path d="M25 14 C30 16, 34 12, 29 9 C26 7, 24 11, 25 14 Z" fill="#E5F2E8" />
      <circle cx="40" cy="7" r="2.2" fill="#FDF0E6" stroke="#9A3424" />
    </svg>
  );
}
