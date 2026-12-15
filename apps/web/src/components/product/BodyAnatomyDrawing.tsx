import {
  formatMeasurement,
  type AnatomyZoneId,
  type ProductSizeProfile,
  type SizeMeasurementRow,
} from "@/lib/sizeChartData";

interface BodyAnatomyDrawingProps {
  profile: ProductSizeProfile;
  selectedRow: SizeMeasurementRow;
  activeZone: AnatomyZoneId | null;
  unit: "cm" | "in";
  onHoverZone: (zone: AnatomyZoneId | null) => void;
}

interface DimensionSpec {
  zone: AnatomyZoneId;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tagX: number;
  tagY: number;
  align?: "start" | "middle" | "end";
}

function getZoneColor(activeZone: AnatomyZoneId | null, zone: AnatomyZoneId) {
  if (!activeZone) return "var(--color-paper)";
  return activeZone === zone ? "var(--color-signal)" : "var(--color-steel)";
}

function getZoneOpacity(activeZone: AnatomyZoneId | null, zone: AnatomyZoneId) {
  if (!activeZone) return 0.9;
  return activeZone === zone ? 1 : 0.35;
}

function DimensionGuide({
  spec,
  valueText,
  activeZone,
  onHoverZone,
}: {
  spec: DimensionSpec;
  valueText: string;
  activeZone: AnatomyZoneId | null;
  onHoverZone: (zone: AnatomyZoneId | null) => void;
}) {
  const isActive = activeZone === spec.zone;
  const stroke = getZoneColor(activeZone, spec.zone);
  const opacity = getZoneOpacity(activeZone, spec.zone);
  const horizontal = Math.abs(spec.y1 - spec.y2) < 4;

  return (
    <g
      onMouseEnter={() => onHoverZone(spec.zone)}
      onMouseLeave={() => onHoverZone(null)}
      style={{ opacity, transition: "opacity 180ms ease", cursor: "pointer" }}
    >
      <line
        x1={spec.x1}
        y1={spec.y1}
        x2={spec.x2}
        y2={spec.y2}
        stroke={stroke}
        strokeWidth={isActive ? 2 : 1.25}
        strokeDasharray={isActive ? undefined : "4 3"}
      />
      {/* Caliper end ticks */}
      {horizontal ? (
        <>
          <line x1={spec.x1} y1={spec.y1 - 4} x2={spec.x1} y2={spec.y1 + 4} stroke={stroke} strokeWidth={1.5} />
          <line x1={spec.x2} y1={spec.y2 - 4} x2={spec.x2} y2={spec.y2 + 4} stroke={stroke} strokeWidth={1.5} />
        </>
      ) : (
        <>
          <line x1={spec.x1 - 4} y1={spec.y1} x2={spec.x1 + 4} y2={spec.y1} stroke={stroke} strokeWidth={1.5} />
          <line x1={spec.x2 - 4} y1={spec.y2} x2={spec.x2 + 4} y2={spec.y2} stroke={stroke} strokeWidth={1.5} />
        </>
      )}
      <circle cx={spec.x1} cy={spec.y1} r={isActive ? 3 : 2} fill={stroke} />
      <circle cx={spec.x2} cy={spec.y2} r={isActive ? 3 : 2} fill={stroke} />

      <text
        x={spec.tagX}
        y={spec.tagY}
        textAnchor={spec.align ?? "start"}
        fill={isActive ? "var(--color-signal)" : "var(--color-paper)"}
        fontSize="9.5"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
        fontWeight={isActive ? "600" : "500"}
      >
        {spec.label}
      </text>
      <text
        x={spec.tagX}
        y={spec.tagY + 11}
        textAnchor={spec.align ?? "start"}
        fill={isActive ? "var(--color-paper)" : "var(--color-steel)"}
        fontSize="8.5"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
      >
        {valueText}
      </text>
    </g>
  );
}

export function BodyAnatomyDrawing({
  profile,
  selectedRow,
  activeZone,
  unit,
  onHoverZone,
}: BodyAnatomyDrawingProps) {
  const isMaxi = /maxi/i.test(profile.silhouetteLabel);

  const specs: DimensionSpec[] = (() => {
    switch (profile.kind) {
      case "saree":
        return [
          { zone: "drape", label: "DRAPE", x1: 68, y1: 86, x2: 146, y2: 312, tagX: 196, tagY: 162 },
          { zone: "blouse", label: "BLOUSE", x1: 192, y1: 224, x2: 248, y2: 224, tagX: 196, tagY: 242 },
          { zone: "bust", label: "BUST", x1: 96, y1: 112, x2: 158, y2: 112, tagX: 196, tagY: 112 },
        ];
      case "footwear":
        return [
          { zone: "footLength", label: "LENGTH", x1: 38, y1: 266, x2: 242, y2: 266, tagX: 140, tagY: 286, align: "middle" },
          { zone: "footWidth", label: "BALL WIDTH", x1: 148, y1: 174, x2: 184, y2: 226, tagX: 196, tagY: 170 },
        ];
      case "skirts":
        return [
          { zone: "waist", label: "WAIST", x1: 95, y1: 84, x2: 161, y2: 84, tagX: 184, tagY: 82 },
          { zone: "hip", label: "HIP", x1: 80, y1: 138, x2: 176, y2: 138, tagX: 184, tagY: 138 },
          { zone: "length", label: "LENGTH", x1: 54, y1: 84, x2: 54, y2: isMaxi ? 320 : 262, tagX: 12, tagY: 190 },
        ];
      case "tshirt":
        return [
          { zone: "shoulder", label: "SHOULDER", x1: 74, y1: 78, x2: 182, y2: 78, tagX: 192, tagY: 70 },
          { zone: "chest", label: "CHEST", x1: 83, y1: 130, x2: 173, y2: 130, tagX: 192, tagY: 130 },
          { zone: "sleeve", label: "SLV", x1: 74, y1: 78, x2: 46, y2: 126, tagX: 10, tagY: 106 },
          { zone: "length", label: "LENGTH", x1: 56, y1: 78, x2: 56, y2: 268, tagX: 12, tagY: 196 },
        ];
      case "tops":
        return [
          { zone: "bust", label: "BUST", x1: 88, y1: 130, x2: 168, y2: 130, tagX: 190, tagY: 128 },
          { zone: "waist", label: "WAIST", x1: 96, y1: 188, x2: 160, y2: 188, tagX: 190, tagY: 188 },
          { zone: "length", label: "LENGTH", x1: 62, y1: 92, x2: 62, y2: 224, tagX: 14, tagY: 160 },
        ];
      case "innerwear":
        return [
          { zone: "bust", label: "BUST", x1: 86, y1: 118, x2: 170, y2: 118, tagX: 190, tagY: 112 },
          { zone: "underbust", label: "BAND", x1: 92, y1: 146, x2: 164, y2: 146, tagX: 190, tagY: 148 },
          { zone: "waist", label: "WAIST", x1: 96, y1: 182, x2: 160, y2: 182, tagX: 190, tagY: 184 },
          { zone: "hip", label: "HIP", x1: 78, y1: 232, x2: 178, y2: 232, tagX: 190, tagY: 232 },
        ];
      default:
        return [
          { zone: "bust", label: "BUST", x1: 89, y1: 118, x2: 167, y2: 118, tagX: 190, tagY: 116 },
          { zone: "waist", label: "WAIST", x1: 97, y1: 166, x2: 159, y2: 166, tagX: 190, tagY: 166 },
          { zone: "hip", label: "HIP", x1: 82, y1: 214, x2: 174, y2: 214, tagX: 190, tagY: 214 },
          { zone: "length", label: "LENGTH", x1: 56, y1: 82, x2: 56, y2: isMaxi ? 326 : 272, tagX: 10, tagY: 196 },
        ];
    }
  })();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-void)] p-4">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
        <span>ANATOMY / {profile.kind.toUpperCase()}</span>
        <span className="text-[var(--color-signal)]">SIZE {selectedRow.size}</span>
      </div>

      <svg
        viewBox="0 0 280 356"
        role="img"
        aria-label={`${profile.silhouetteLabel} body anatomy diagram`}
        className="mx-auto block h-auto w-full max-w-[270px]"
      >
        <defs>
          <pattern id="fs-anatomy-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke="var(--color-steel)"
              strokeWidth="0.4"
              strokeOpacity="0.16"
            />
          </pattern>
        </defs>

        <rect width="280" height="356" rx="10" fill="url(#fs-anatomy-grid)" />

        {/* Center vertical construction datum axis */}
        {profile.kind !== "footwear" ? (
          <line
            x1="128"
            y1="16"
            x2="128"
            y2="342"
            stroke="var(--color-steel)"
            strokeWidth="0.7"
            strokeDasharray="2 4"
            strokeOpacity="0.4"
          />
        ) : null}

        {/* Category-specific Browser Vector Drawing */}
        {profile.kind === "footwear" ? (
          <g fill="none" stroke="var(--color-paper)" strokeWidth="1.5" strokeLinejoin="round">
            {/* Anatomical foot side profile + sole contour */}
            <path
              d="M42 224 C42 192, 58 148, 66 96 L108 98 C108 136, 126 168, 166 184 C202 198, 240 202, 240 226 C240 242, 224 246, 188 246 L68 246 C48 246, 42 238, 42 224 Z"
              fill="var(--color-panel)"
              fillOpacity="0.65"
            />
            <path d="M52 246 L232 246 L228 254 L56 254 Z" stroke="var(--color-steel)" strokeWidth="1" />
            <path d="M70 144 C88 146, 98 156, 108 168" stroke="var(--color-steel)" strokeDasharray="3 3" strokeWidth="1" />
          </g>
        ) : null}

        {profile.kind === "skirts" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.25">
            {/* Upper waist anchor silhouette + detailed skirt drape */}
            <path d="M98 42 L94 84 M158 42 L162 84" strokeOpacity="0.55" />
            <path
              d={
                isMaxi
                  ? "M94 84 C94 98, 82 122, 80 142 L68 320 C108 328, 148 328, 188 320 L176 142 C174 122, 162 98, 162 84 Z"
                  : "M94 84 C94 98, 82 122, 80 142 L72 262 C110 270, 146 270, 184 262 L176 142 C174 122, 162 98, 162 84 Z"
              }
              stroke="var(--color-paper)"
              strokeWidth="1.5"
              fill="var(--color-panel)"
              fillOpacity="0.65"
            />
            <path d="M108 92 L102 252 M128 92 L128 258 M148 92 L154 252" stroke="var(--color-steel)" strokeOpacity="0.35" strokeWidth="0.9" />
            {/* Lower legs continuation */}
            <path
              d={isMaxi ? "M108 324 L106 344 M148 324 L150 344" : "M108 267 L106 344 M148 267 L150 344"}
              strokeOpacity="0.5"
            />
          </g>
        ) : null}

        {profile.kind === "tshirt" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.2">
            <ellipse cx="128" cy="40" rx="14" ry="18" strokeOpacity="0.5" />
            <path d="M118 56 L118 72 L74 78 L46 126 L70 138 L83 116 L83 268 L173 268 L173 116 L186 138 L210 126 L182 78 L138 72 L138 56"
              stroke="var(--color-paper)"
              strokeWidth="1.5"
              fill="var(--color-panel)"
              fillOpacity="0.65"
              strokeLinejoin="round"
            />
            <path d="M112 73 C122 86, 134 86, 144 73" stroke="var(--color-paper)" strokeWidth="1.2" />
            <path d="M96 268 L94 332 M160 268 L162 332" strokeOpacity="0.4" />
          </g>
        ) : null}

        {profile.kind === "tops" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.2">
            <ellipse cx="128" cy="42" rx="14" ry="18" strokeOpacity="0.55" />
            <path d="M118 58 L116 74 C98 78, 86 84, 80 102 L72 174 M138 58 L140 74 C158 78, 170 84, 176 102 L184 174" strokeOpacity="0.45" />
            {/* Camisole / fitted top contour */}
            <path
              d="M98 84 L98 106 C90 118, 88 134, 90 150 L96 188 L90 224 L166 224 L160 188 L166 150 C168 134, 166 118, 158 106 L158 84"
              stroke="var(--color-paper)"
              strokeWidth="1.5"
              fill="var(--color-panel)"
              fillOpacity="0.68"
              strokeLinejoin="round"
            />
            <path d="M98 106 C112 120, 122 114, 128 112 C134 114, 144 120, 158 106" stroke="var(--color-paper)" strokeWidth="1.2" />
            <path d="M90 224 L82 284 M166 224 L174 284" strokeOpacity="0.4" />
          </g>
        ) : null}

        {profile.kind === "innerwear" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.2">
            <ellipse cx="128" cy="40" rx="14" ry="17" strokeOpacity="0.55" />
            <path
              d="M118 56 L116 72 C96 76, 84 88, 84 110 C84 130, 92 142, 94 156 C96 172, 98 182, 94 198 C86 216, 78 230, 82 254 L106 278 L128 290 L150 278 L174 254 C178 230, 170 216, 162 198 C158 182, 160 172, 162 156 C164 142, 172 130, 172 110 C172 88, 160 76, 140 72 L138 56"
              stroke="var(--color-paper)"
              strokeWidth="1.4"
              fill="var(--color-panel)"
              fillOpacity="0.6"
            />
            <path d="M90 120 C104 136, 122 136, 128 122 C134 136, 152 136, 166 120" stroke="var(--color-signal)" strokeOpacity="0.7" />
            <path d="M84 228 Q128 242 172 228" stroke="var(--color-steel)" strokeDasharray="3 3" />
          </g>
        ) : null}

        {profile.kind === "saree" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.2">
            <ellipse cx="128" cy="36" rx="13" ry="16" strokeOpacity="0.55" />
            {/* Blouse + pleated saree drape */}
            <path
              d="M96 80 L88 134 L168 134 L160 80 C142 74, 114 74, 96 80 Z"
              stroke="var(--color-paper)"
              fill="var(--color-panel)"
              fillOpacity="0.5"
            />
            <path
              d="M92 154 L72 316 C108 322, 142 322, 166 316 L158 154 Z"
              stroke="var(--color-paper)"
              strokeWidth="1.4"
              fill="var(--color-panel)"
              fillOpacity="0.65"
            />
            {/* Diagonal pallu across torso */}
            <path
              d="M158 154 L96 80 L114 76 L166 150 L156 266"
              stroke="var(--color-signal)"
              strokeWidth="1.5"
            />
            {/* Unstitched blouse fabric callout box */}
            <rect
              x="192"
              y="188"
              width="56"
              height="36"
              rx="4"
              stroke="var(--color-paper)"
              strokeDasharray="3 2"
              fill="var(--color-panel)"
              fillOpacity="0.7"
            />
            <text x="220" y="210" textAnchor="middle" fill="var(--color-steel)" fontSize="8" fontFamily="JetBrains Mono, monospace">
              0.80 m
            </text>
          </g>
        ) : null}

        {profile.kind === "dress" ? (
          <g fill="none" stroke="var(--color-steel)" strokeWidth="1.2">
            <ellipse cx="128" cy="38" rx="13" ry="16" strokeOpacity="0.55" />
            <path d="M118 54 L116 70 L84 82 L68 156 M138 54 L140 70 L172 82 L188 156" strokeOpacity="0.45" />
            <path
              d={
                isMaxi
                  ? "M98 78 L92 118 C92 138, 98 154, 97 166 C92 184, 82 202, 78 228 L68 326 C108 334, 148 334, 188 326 L178 228 C174 202, 164 184, 159 166 C158 154, 164 138, 164 118 L158 78 C142 84, 114 84, 98 78 Z"
                  : "M98 78 L92 118 C92 138, 98 154, 97 166 C92 184, 82 202, 78 228 L72 272 C110 278, 146 278, 184 272 L178 228 C174 202, 164 184, 159 166 C158 154, 164 138, 164 118 L158 78 C142 84, 114 84, 98 78 Z"
              }
              stroke="var(--color-paper)"
              strokeWidth="1.5"
              fill="var(--color-panel)"
              fillOpacity="0.68"
              strokeLinejoin="round"
            />
            <path
              d={isMaxi ? "M110 330 L108 346 M146 330 L148 346" : "M110 275 L108 344 M146 275 L148 344"}
              strokeOpacity="0.45"
            />
          </g>
        ) : null}

        {/* Interactive Measurement Calipers */}
        {specs.map((spec) => (
          <DimensionGuide
            key={spec.zone}
            spec={spec}
            activeZone={activeZone}
            onHoverZone={onHoverZone}
            valueText={formatMeasurement(
              selectedRow.values[spec.zone],
              unit,
              profile.isLengthInMeters && (spec.zone === "drape" || spec.zone === "blouse"),
            )}
          />
        ))}
      </svg>

      <p className="mt-2 text-center font-mono text-[10px] text-[var(--color-steel)]">
        Hover a dimension or table row to highlight anatomical fit zones
      </p>
    </div>
  );
}
