export interface Room {
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height: number;
  color: string;
}

export interface InfrastructureElement {
  id: string;
  type: string;
  description: string;
  x: number;
  y: number;
  endX?: number;
  endY?: number;
  color: string;
}

export interface DesignTemplate {
  id: string;
  name: string;
  style: string;
  plotSize: string;
  plotWidth: number;
  plotLength: number;
  rooms: Room[];
  description: string;
  thumbnailUrl?: string;
}

export interface CostEstimate {
  construction: number;
  electrical: number;
  plumbing: number;
  total: number;
  currency: string;
  breakdown: { category: string; amount: number; unit: string }[];
}

export const DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    id: "modern-20x40",
    name: "Modern Urban 20x40",
    style: "modern",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 40,
    description: "A compact modern home with open-plan living area, two bedrooms, and efficient space utilization.",
    rooms: [
      { name: "Living Room", x: 0, y: 0, width: 20, length: 15, height: 10, color: "#4A90D9" },
      { name: "Kitchen", x: 0, y: 15, width: 10, length: 10, height: 10, color: "#E8A838" },
      { name: "Dining", x: 10, y: 15, width: 10, length: 10, height: 10, color: "#5CB85C" },
      { name: "Bedroom 1", x: 0, y: 25, width: 12, length: 12, height: 10, color: "#9B59B6" },
      { name: "Bedroom 2", x: 12, y: 25, width: 8, length: 12, height: 10, color: "#E74C3C" },
      { name: "Bathroom", x: 0, y: 37, width: 8, length: 3, height: 10, color: "#1ABC9C" },
      { name: "Utility", x: 8, y: 37, width: 12, length: 3, height: 10, color: "#95A5A6" },
    ],
  },
  {
    id: "modern-30x60",
    name: "Modern Spacious 30x60",
    style: "modern",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "A spacious modern home with 3 bedrooms, open kitchen, home office, and double garage.",
    rooms: [
      { name: "Living Room", x: 0, y: 0, width: 30, length: 20, height: 12, color: "#4A90D9" },
      { name: "Kitchen", x: 0, y: 20, width: 15, length: 15, height: 12, color: "#E8A838" },
      { name: "Dining", x: 15, y: 20, width: 15, length: 15, height: 12, color: "#5CB85C" },
      { name: "Master Bedroom", x: 0, y: 35, width: 18, length: 15, height: 12, color: "#9B59B6" },
      { name: "Bedroom 2", x: 18, y: 35, width: 12, length: 12, height: 12, color: "#E74C3C" },
      { name: "Bedroom 3", x: 18, y: 47, width: 12, length: 10, height: 12, color: "#F39C12" },
      { name: "Home Office", x: 0, y: 50, width: 10, length: 10, height: 12, color: "#2ECC71" },
      { name: "Bathroom 1", x: 10, y: 50, width: 8, length: 5, height: 12, color: "#1ABC9C" },
      { name: "Bathroom 2", x: 0, y: 55, width: 8, length: 5, height: 12, color: "#16A085" },
      { name: "Garage", x: 22, y: 55, width: 8, length: 5, height: 12, color: "#7F8C8D" },
    ],
  },
  {
    id: "traditional-20x40",
    name: "Traditional Indian 20x40",
    style: "traditional_indian",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 40,
    description: "Classic Indian home layout with central courtyard concept, puja room, and vastu-compliant design.",
    rooms: [
      { name: "Verandah", x: 2, y: 0, width: 16, length: 6, height: 10, color: "#D4A017" },
      { name: "Living Room", x: 0, y: 6, width: 20, length: 12, height: 10, color: "#C0392B" },
      { name: "Puja Room", x: 16, y: 6, width: 4, length: 6, height: 10, color: "#F1C40F" },
      { name: "Kitchen", x: 0, y: 18, width: 10, length: 10, height: 10, color: "#E67E22" },
      { name: "Store Room", x: 10, y: 18, width: 10, length: 10, height: 10, color: "#95A5A6" },
      { name: "Bedroom 1", x: 0, y: 28, width: 12, length: 12, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 12, y: 28, width: 8, length: 12, height: 10, color: "#2980B9" },
    ],
  },
  {
    id: "traditional-30x60",
    name: "Traditional Indian 30x60",
    style: "traditional_indian",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "Spacious traditional Indian home with drawing room, separate kitchen, 3 bedrooms, and prayer room.",
    rooms: [
      { name: "Verandah", x: 3, y: 0, width: 24, length: 8, height: 10, color: "#D4A017" },
      { name: "Drawing Room", x: 0, y: 8, width: 30, length: 14, height: 10, color: "#C0392B" },
      { name: "Dining Hall", x: 0, y: 22, width: 18, length: 12, height: 10, color: "#E67E22" },
      { name: "Kitchen", x: 18, y: 22, width: 12, length: 12, height: 10, color: "#D35400" },
      { name: "Puja Room", x: 24, y: 8, width: 6, length: 6, height: 10, color: "#F1C40F" },
      { name: "Master Bedroom", x: 0, y: 34, width: 18, length: 14, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 18, y: 34, width: 12, length: 12, height: 10, color: "#2980B9" },
      { name: "Bedroom 3", x: 0, y: 48, width: 14, length: 12, height: 10, color: "#27AE60" },
      { name: "Bathroom 1", x: 14, y: 48, width: 8, length: 6, height: 10, color: "#1ABC9C" },
      { name: "Bathroom 2", x: 22, y: 46, width: 8, length: 8, height: 10, color: "#16A085" },
      { name: "Store", x: 14, y: 54, width: 16, length: 6, height: 10, color: "#95A5A6" },
    ],
  },
  {
    id: "compact-urban-15x30",
    name: "Compact Urban Studio 15x30",
    style: "compact_urban",
    plotSize: "small",
    plotWidth: 15,
    plotLength: 30,
    description: "Ultra-efficient compact urban design for small plots with smart space optimization.",
    rooms: [
      { name: "Living + Dining", x: 0, y: 0, width: 15, length: 12, height: 9, color: "#3498DB" },
      { name: "Kitchen", x: 0, y: 12, width: 8, length: 8, height: 9, color: "#E67E22" },
      { name: "Bedroom", x: 8, y: 12, width: 7, length: 10, height: 9, color: "#9B59B6" },
      { name: "Bathroom", x: 8, y: 22, width: 7, length: 5, height: 9, color: "#1ABC9C" },
      { name: "Utility / Store", x: 0, y: 20, width: 8, length: 7, height: 9, color: "#95A5A6" },
      { name: "Balcony", x: 0, y: 27, width: 15, length: 3, height: 9, color: "#BDC3C7" },
    ],
  },
  {
    id: "compact-urban-20x40",
    name: "Compact Urban 20x40",
    style: "compact_urban",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 40,
    description: "Optimized urban design with 2 bedrooms and efficient floor plan for busy city life.",
    rooms: [
      { name: "Living Room", x: 0, y: 0, width: 20, length: 12, height: 9, color: "#3498DB" },
      { name: "Kitchen + Dining", x: 0, y: 12, width: 20, length: 10, height: 9, color: "#E67E22" },
      { name: "Bedroom 1", x: 0, y: 22, width: 12, length: 10, height: 9, color: "#9B59B6" },
      { name: "Bedroom 2", x: 12, y: 22, width: 8, length: 10, height: 9, color: "#E74C3C" },
      { name: "Bathroom", x: 0, y: 32, width: 8, length: 5, height: 9, color: "#1ABC9C" },
      { name: "Wash Area", x: 8, y: 32, width: 12, length: 5, height: 9, color: "#16A085" },
      { name: "Terrace Access", x: 6, y: 37, width: 8, length: 3, height: 9, color: "#BDC3C7" },
    ],
  },
  {
    id: "modern-40x80",
    name: "Modern Villa 40x80",
    style: "modern",
    plotSize: "large",
    plotWidth: 40,
    plotLength: 80,
    description: "Luxury modern villa with 4 bedrooms, home theater, gym, and swimming pool area.",
    rooms: [
      { name: "Foyer", x: 14, y: 0, width: 12, length: 8, height: 14, color: "#BDC3C7" },
      { name: "Living Room", x: 0, y: 8, width: 25, length: 20, height: 14, color: "#4A90D9" },
      { name: "Dining Room", x: 25, y: 8, width: 15, length: 15, height: 14, color: "#5CB85C" },
      { name: "Kitchen", x: 25, y: 23, width: 15, length: 15, height: 14, color: "#E8A838" },
      { name: "Home Office", x: 0, y: 28, width: 12, length: 12, height: 14, color: "#2ECC71" },
      { name: "Guest Room", x: 12, y: 28, width: 13, length: 10, height: 14, color: "#F39C12" },
      { name: "Master Bedroom", x: 0, y: 40, width: 22, length: 18, height: 14, color: "#9B59B6" },
      { name: "Master Bathroom", x: 22, y: 40, width: 8, length: 10, height: 14, color: "#1ABC9C" },
      { name: "Bedroom 2", x: 30, y: 38, width: 10, length: 14, height: 14, color: "#E74C3C" },
      { name: "Bedroom 3", x: 0, y: 58, width: 14, length: 14, height: 14, color: "#3498DB" },
      { name: "Bedroom 4", x: 14, y: 58, width: 14, length: 14, height: 14, color: "#E67E22" },
      { name: "Gym", x: 28, y: 52, width: 12, length: 14, height: 14, color: "#E74C3C" },
      { name: "Home Theater", x: 0, y: 72, width: 20, length: 8, height: 14, color: "#2C3E50" },
      { name: "Pool Area", x: 20, y: 66, width: 20, length: 14, height: 14, color: "#3498DB" },
    ],
  },
];

export function getElectricalRecommendations(
  template: DesignTemplate,
  tier: string,
): InfrastructureElement[] {
  const elements: InfrastructureElement[] = [];

  if (tier === "free") {
    elements.push({
      id: "main-panel",
      type: "main_panel",
      description: "Main electrical panel",
      x: 1,
      y: 1,
      color: "#F1C40F",
    });
    return elements;
  }

  elements.push(
    {
      id: "main-panel",
      type: "main_panel",
      description: "Main electrical distribution panel",
      x: 1,
      y: 1,
      color: "#F1C40F",
    },
    {
      id: "living-circuit",
      type: "circuit",
      description: "Living room circuit (15A)",
      x: 2,
      y: 2,
      endX: template.plotWidth - 2,
      endY: template.plotLength / 4,
      color: "#F39C12",
    },
    {
      id: "bedroom-circuit",
      type: "circuit",
      description: "Bedroom circuits (10A each)",
      x: 2,
      y: template.plotLength / 2,
      endX: template.plotWidth - 2,
      endY: template.plotLength - 2,
      color: "#E67E22",
    },
    {
      id: "kitchen-circuit",
      type: "circuit",
      description: "Kitchen power circuit (20A)",
      x: 2,
      y: template.plotLength / 4,
      endX: template.plotWidth / 2,
      endY: template.plotLength / 2,
      color: "#D35400",
    },
  );

  if (tier === "premium") {
    elements.push(
      {
        id: "solar-connection",
        type: "solar",
        description: "Solar panel connection points",
        x: template.plotWidth / 4,
        y: 0,
        color: "#27AE60",
      },
      {
        id: "ev-charger",
        type: "ev_charger",
        description: "EV charging point",
        x: template.plotWidth - 3,
        y: 2,
        color: "#2ECC71",
      },
      {
        id: "smart-home",
        type: "smart_hub",
        description: "Smart home automation hub",
        x: template.plotWidth / 2,
        y: template.plotLength / 2,
        color: "#3498DB",
      },
    );
  }

  return elements;
}

export function getPlumbingRecommendations(
  template: DesignTemplate,
  tier: string,
): InfrastructureElement[] {
  const elements: InfrastructureElement[] = [];

  if (tier === "free") {
    elements.push({
      id: "main-water",
      type: "water_inlet",
      description: "Main water supply inlet",
      x: 0,
      y: template.plotLength / 2,
      color: "#3498DB",
    });
    return elements;
  }

  elements.push(
    {
      id: "main-water",
      type: "water_inlet",
      description: "Main water supply inlet",
      x: 0,
      y: template.plotLength / 2,
      color: "#2980B9",
    },
    {
      id: "overhead-tank",
      type: "overhead_tank",
      description: "Overhead water storage tank",
      x: template.plotWidth / 2,
      y: 0,
      color: "#3498DB",
    },
    {
      id: "kitchen-water",
      type: "water_line",
      description: "Kitchen water supply line",
      x: 0,
      y: template.plotLength / 2,
      endX: template.plotWidth / 2,
      endY: template.plotLength / 3,
      color: "#2980B9",
    },
    {
      id: "bathroom-water",
      type: "water_line",
      description: "Bathroom water supply",
      x: template.plotWidth / 2,
      y: 0,
      endX: template.plotWidth / 4,
      endY: template.plotLength - 5,
      color: "#3498DB",
    },
    {
      id: "drainage",
      type: "drainage",
      description: "Main drainage pipe",
      x: template.plotWidth / 2,
      y: template.plotLength,
      endX: template.plotWidth / 2,
      endY: 0,
      color: "#7F8C8D",
    },
  );

  if (tier === "premium") {
    elements.push(
      {
        id: "rainwater-harvesting",
        type: "rainwater_harvest",
        description: "Rainwater harvesting system",
        x: template.plotWidth - 2,
        y: 2,
        color: "#1ABC9C",
      },
      {
        id: "sewage-treatment",
        type: "sewage_treatment",
        description: "Sewage treatment plant connection",
        x: template.plotWidth - 2,
        y: template.plotLength - 2,
        color: "#95A5A6",
      },
      {
        id: "borewell",
        type: "borewell",
        description: "Borewell connection point",
        x: 2,
        y: template.plotLength - 2,
        color: "#27AE60",
      },
    );
  }

  return elements;
}

export function getCostEstimate(
  template: DesignTemplate,
  tier: string,
): CostEstimate {
  const area = template.plotWidth * template.plotLength;
  const ratePerSqFt = template.style === "modern" ? 1800 : template.style === "traditional_indian" ? 1500 : 1600;

  const construction = area * ratePerSqFt;
  const electrical = area * 120;
  const plumbing = area * 80;
  const total = construction + electrical + plumbing;

  return {
    construction,
    electrical,
    plumbing,
    total,
    currency: "INR",
    breakdown: [
      { category: "Foundation & Structure", amount: Math.round(construction * 0.35), unit: "₹" },
      { category: "Brickwork & Masonry", amount: Math.round(construction * 0.25), unit: "₹" },
      { category: "Roofing", amount: Math.round(construction * 0.15), unit: "₹" },
      { category: "Flooring & Finishing", amount: Math.round(construction * 0.15), unit: "₹" },
      { category: "Doors & Windows", amount: Math.round(construction * 0.10), unit: "₹" },
      { category: "Electrical Wiring", amount: electrical, unit: "₹" },
      { category: "Plumbing & Pipelines", amount: plumbing, unit: "₹" },
    ],
  };
}

export function findBestTemplate(
  plotWidth: number,
  plotLength: number,
  style: string,
): DesignTemplate {
  const area = plotWidth * plotLength;
  let plotSize = "small";
  if (area > 1200) plotSize = "large";
  else if (area > 600) plotSize = "medium";

  const styleMap: Record<string, string> = {
    modern: "modern",
    traditional_indian: "traditional_indian",
    compact_urban: "compact_urban",
  };

  const normalizedStyle = styleMap[style] || "modern";

  const match = DESIGN_TEMPLATES.find(
    (t) => t.style === normalizedStyle && t.plotSize === plotSize,
  );

  if (match) return match;

  const styleMatch = DESIGN_TEMPLATES.find((t) => t.style === normalizedStyle);
  if (styleMatch) return styleMatch;

  return DESIGN_TEMPLATES[0];
}
