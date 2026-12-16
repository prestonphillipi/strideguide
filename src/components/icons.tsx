import { Footprints, Glasses, Hand, PersonStanding, Shirt } from "lucide-react";
import type { BodyArea } from "@/lib/engine/exercises";
import type { ClothingGroups } from "@/lib/engine/clothing";

const base = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

/** Simple line icons for each body area (no external images). */
export function BodyIcon({ area }: { area: BodyArea }) {
  switch (area) {
    case "feet":
      return <Footprints className="h-5 w-5" />;
    case "full_body":
      return <PersonStanding className="h-5 w-5" />;
    case "calves":
      // lower leg with calf bulge
      return (
        <svg {...base}>
          <path d="M10 3v5c0 2 -2 3.5 -2 6.5S10 19 10 19" />
          <path d="M14 3v6c0 2 1 3 1 5s-1 3 -1 5" />
          <path d="M10 19h5.5a1.5 1.5 0 0 1 0 3H9" />
        </svg>
      );
    case "hamstrings":
    case "quads":
      // thigh
      return (
        <svg {...base}>
          <path d="M8 3c-1 4 -1.5 8 0 12l1 5" />
          <path d="M16 3c1 4 1 8 -1 12l-1 5" />
          {area === "quads" ? <path d="M10.5 7c.5 2 .5 4 0 6M13.5 7c-.5 2 -.5 4 0 6" /> : <path d="M12 6v8" />}
        </svg>
      );
    case "hips":
      // pelvis
      return (
        <svg {...base}>
          <path d="M4 7c2 -1 5 -1.5 8 -1.5S18 6 20 7c0 4 -2 7 -5 8l-3 2 -3 -2c-3 -1 -5 -4 -5 -8z" />
          <circle cx="8" cy="11" r="1.5" />
          <circle cx="16" cy="11" r="1.5" />
        </svg>
      );
    case "glutes":
      return (
        <svg {...base}>
          <path d="M12 5v9" />
          <path d="M12 6c-5 0 -8 3 -8 7s3 6 8 4" />
          <path d="M12 6c5 0 8 3 8 7s-3 6 -8 4" />
        </svg>
      );
    case "lower_back":
      // spine
      return (
        <svg {...base}>
          <rect x="9.5" y="2.5" width="5" height="3.5" rx="1.2" />
          <rect x="9.5" y="8" width="5" height="3.5" rx="1.2" />
          <rect x="9.5" y="13.5" width="5" height="3.5" rx="1.2" />
          <path d="M12 19v3" />
        </svg>
      );
    case "core":
      return (
        <svg {...base}>
          <path d="M7 3c-1 6 -1 12 0 18h10c1 -6 1 -12 0 -18" />
          <path d="M12 6v12M9 9h6M9 13h6" />
        </svg>
      );
  }
}

export function ClothingIcon({ group }: { group: keyof ClothingGroups }) {
  switch (group) {
    case "headwear":
      return (
        <svg {...base}>
          <path d="M4 17a8 8 0 0 1 16 0" />
          <path d="M3 17h18v3H3z" />
          <circle cx="12" cy="6" r="1.5" />
        </svg>
      );
    case "upper":
      return <Shirt className="h-5 w-5" />;
    case "lower":
      return (
        <svg {...base}>
          <path d="M6 3h12l1 18h-5l-2 -9 -2 9H5z" />
          <path d="M6 7h12" />
        </svg>
      );
    case "handsFeet":
      return <Hand className="h-5 w-5" />;
    case "accessories":
      return <Glasses className="h-5 w-5" />;
  }
}
