import { useId, type Ref } from "react";

interface Props {
  className: string;
  svgRef?: Ref<SVGSVGElement>;
}

export function BrandLogo({ className, svgRef }: Props) {
  // The logo can be on screen twice, so gradient ids must be unique.
  const prefix = `bs${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const url = (name: string) => `url(#${prefix}${name})`;
  const gradients = [
    { name: "left", box: [16, 26, 60, 96], stops: ["#FF9E1B", "#FF5E3A"] },
    { name: "right", box: [60, 26, 104, 96], stops: ["#38BDF8", "#6366F1"] },
    { name: "bolt", box: [48, 36, 72, 86], stops: ["#FEF08A", "#FACC15", "#F97316"] },
    { name: "spark", box: [80, 8, 112, 40], stops: ["#FDE047", "#FB7185"] },
  ];

  return (
    <svg ref={svgRef} viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {gradients.map(({ name, box: [x1, y1, x2, y2], stops }) => (
          <linearGradient key={name} id={prefix + name} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
            {stops.map((color, i) => (
              <stop key={color} offset={`${(i * 100) / (stops.length - 1)}%`} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
      <ellipse cx="60" cy="64" rx="49" ry="18" transform="rotate(-18 60 64)" stroke="#F59E0B" strokeWidth="3.2" strokeDasharray="10 6" strokeLinecap="round" opacity="0.85" />
      <path d="M57 30C44 26 28 33 25 46C18 50 16 62 22 70C19 80 26 92 38 94C45 98 55 96 57 88V30Z" fill={url("left")} stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M34 48C39 46 44 49 45 54M30 67C35 65 41 67 43 72M39 83C43 81 48 82 50 86" stroke="#FFFBEB" strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
      <path d="M63 30C76 26 92 33 95 46C102 50 104 62 98 70C101 80 94 92 82 94C75 98 65 96 63 88V30Z" fill={url("right")} stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M86 48C81 46 76 49 75 54M90 67C85 65 79 67 77 72M81 83C77 81 72 82 70 86" stroke="#F0F9FF" strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
      <path d="M64 34L47 62H60L55 88L75 58H61L64 34Z" fill={url("bolt")} stroke="#1E293B" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M96 10L99.5 19.5L109 23L99.5 26.5L96 36L92.5 26.5L83 23L92.5 19.5L96 10Z" fill={url("spark")} stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="4" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.2" />
      <circle cx="103" cy="92" r="3.5" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
    </svg>
  );
}
