interface BrandLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function BrandLoader({ label = "Loading...", fullScreen = false }: BrandLoaderProps) {
  const spokes = Array.from({ length: 12 });

  return (
    <div
      className={`w-full flex items-center justify-center rounded-2xl bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70 border border-slate-100 ${
        fullScreen ? "min-h-screen rounded-none border-0" : "min-h-[340px] py-12 px-4"
      }`}
    >
      <div className="flex flex-col items-center text-center">
        <img
          src="/sri-raghava-logo.png"
          alt="Sri Raghava Biotech Private Limited"
          className="h-24 w-auto object-contain mb-5"
        />

        {/* 12-spoke biotech blue/teal spinner */}
        <div className="relative w-11 h-11 mb-3 animate-spin" style={{ animationDuration: "1.1s" }}>
          {spokes.map((_, i) => {
            const angle = i * 30;
            const opacity = Math.max(0.15, (i + 1) / 12);
            return (
              <span
                key={i}
                className="absolute left-1/2 top-0 w-1 h-3 rounded-full -ml-0.5 origin-[50%_22px]"
                style={{
                  transform: `rotate(${angle}deg)`,
                  backgroundColor: i >= 9 ? "#005A9C" : i >= 6 ? "#0082B3" : "#00B884",
                  opacity,
                }}
              />
            );
          })}
        </div>

        <p className="text-sm font-medium text-[#005A9C] tracking-wide">{label}</p>
      </div>
    </div>
  );
}
