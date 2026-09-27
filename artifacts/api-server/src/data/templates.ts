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

  // ─── ONE-STORY MODERN MINIMALIST ───────────────────────────────────────────
  {
    id: "modern-minimalist-1story-25x50",
    name: "Modern Minimalist 1-Story 25×50",
    style: "modern_minimalist",
    plotSize: "medium",
    plotWidth: 25,
    plotLength: 50,
    description: "Single-story modern minimalist home with open-plan living, flat roof, 3 bedrooms, and indoor-outdoor flow. Clean lines, large windows, neutral palette.",
    rooms: [
      { name: "Covered Entrance", x: 8, y: 0, width: 9, length: 4, height: 10, color: "#BDC3C7" },
      { name: "Open Living + Dining", x: 0, y: 4, width: 25, length: 16, height: 10, color: "#5DADE2" },
      { name: "Modular Kitchen", x: 0, y: 20, width: 12, length: 10, height: 10, color: "#F0B27A" },
      { name: "Study / Work Nook", x: 12, y: 20, width: 13, length: 10, height: 10, color: "#82E0AA" },
      { name: "Master Suite", x: 0, y: 30, width: 14, length: 12, height: 10, color: "#A569BD" },
      { name: "Master Ensuite", x: 14, y: 30, width: 6, length: 8, height: 10, color: "#45B39D" },
      { name: "Bedroom 2", x: 20, y: 30, width: 5, length: 12, height: 10, color: "#EC7063" },
      { name: "Bedroom 3", x: 0, y: 42, width: 13, length: 8, height: 10, color: "#5DADE2" },
      { name: "Common Bathroom", x: 13, y: 42, width: 7, length: 5, height: 10, color: "#1ABC9C" },
      { name: "Utility / Laundry", x: 20, y: 42, width: 5, length: 5, height: 10, color: "#95A5A6" },
      { name: "Inner Courtyard", x: 13, y: 47, width: 12, length: 3, height: 10, color: "#A9DFBF" },
    ],
  },

  // ─── TWO-STORY MODERN MINIMALIST ────────────────────────────────────────────
  {
    id: "modern-minimalist-2story-25x50",
    name: "Modern Minimalist 2-Story 25×50",
    style: "modern_minimalist",
    plotSize: "medium",
    plotWidth: 25,
    plotLength: 50,
    description: "Two-story modern minimalist home. Ground floor: social spaces, kitchen, guest room. First floor: 3 bedrooms with private balconies. Flat roof terrace.",
    rooms: [
      { name: "Entrance Lobby [G]", x: 9, y: 0, width: 7, length: 5, height: 10, color: "#BDC3C7" },
      { name: "Living Room [G]", x: 0, y: 5, width: 25, length: 14, height: 10, color: "#5DADE2" },
      { name: "Open Kitchen [G]", x: 0, y: 19, width: 13, length: 11, height: 10, color: "#F0B27A" },
      { name: "Dining [G]", x: 13, y: 19, width: 12, length: 11, height: 10, color: "#82E0AA" },
      { name: "Guest Bedroom [G]", x: 0, y: 30, width: 14, length: 10, height: 10, color: "#D2B4DE" },
      { name: "Guest Bath [G]", x: 14, y: 30, width: 6, length: 6, height: 10, color: "#45B39D" },
      { name: "Utility + Garage [G]", x: 20, y: 30, width: 5, length: 10, height: 10, color: "#95A5A6" },
      { name: "Staircase [G]", x: 20, y: 40, width: 5, length: 10, height: 10, color: "#ABB2B9" },
      { name: "Garden / Patio [G]", x: 0, y: 40, width: 20, length: 10, height: 2, color: "#A9DFBF" },
      { name: "Master Suite [F1]", x: 0, y: 0, width: 15, length: 14, height: 10, color: "#A569BD" },
      { name: "Master Balcony [F1]", x: 0, y: 14, width: 15, length: 4, height: 5, color: "#D5D8DC" },
      { name: "Master Bath [F1]", x: 15, y: 0, width: 10, length: 10, height: 10, color: "#45B39D" },
      { name: "Bedroom 2 [F1]", x: 0, y: 18, width: 12, length: 12, height: 10, color: "#EC7063" },
      { name: "Balcony 2 [F1]", x: 12, y: 18, width: 8, length: 4, height: 5, color: "#D5D8DC" },
      { name: "Bedroom 3 [F1]", x: 0, y: 30, width: 12, length: 10, height: 10, color: "#5DADE2" },
      { name: "Common Bath [F1]", x: 12, y: 22, width: 8, length: 8, height: 10, color: "#1ABC9C" },
      { name: "Roof Terrace [F1]", x: 12, y: 30, width: 13, length: 10, height: 3, color: "#AED6F1" },
    ],
  },

  // ─── ONE-STORY TRADITIONAL HAVELI ───────────────────────────────────────────
  {
    id: "haveli-1story-30x60",
    name: "Traditional Haveli 1-Story 30×60",
    style: "traditional_haveli",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "Authentic single-story Indian Haveli layout with central open courtyard (Chowk), ornate verandah, Puja room, Diwan-Khana, and vastu-compliant room placements. Hand-carved jaali details envisioned.",
    rooms: [
      { name: "Darwaza (Gateway)", x: 10, y: 0, width: 10, length: 5, height: 12, color: "#B7950B" },
      { name: "Outer Verandah", x: 0, y: 5, width: 30, length: 6, height: 10, color: "#D4AC0D" },
      { name: "Diwan-Khana (Sitting)", x: 0, y: 11, width: 14, length: 12, height: 11, color: "#C0392B" },
      { name: "Puja / Mandir", x: 24, y: 11, width: 6, length: 8, height: 11, color: "#F1C40F" },
      { name: "Central Courtyard (Chowk)", x: 7, y: 11, width: 17, length: 18, height: 0, color: "#F9E79F" },
      { name: "Inner Verandah N", x: 0, y: 23, width: 7, length: 6, height: 10, color: "#D4AC0D" },
      { name: "Inner Verandah S", x: 23, y: 23, width: 7, length: 6, height: 10, color: "#D4AC0D" },
      { name: "Rasoi (Kitchen)", x: 0, y: 29, width: 14, length: 12, height: 10, color: "#E67E22" },
      { name: "Bhandar (Store)", x: 14, y: 29, width: 7, length: 8, height: 10, color: "#95A5A6" },
      { name: "Dining Hall", x: 21, y: 29, width: 9, length: 12, height: 10, color: "#D35400" },
      { name: "Master Bedroom", x: 0, y: 41, width: 16, length: 12, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 16, y: 41, width: 14, length: 12, height: 10, color: "#2980B9" },
      { name: "Bedroom 3", x: 0, y: 53, width: 14, length: 7, height: 10, color: "#27AE60" },
      { name: "Bathroom 1", x: 14, y: 53, width: 8, length: 4, height: 10, color: "#1ABC9C" },
      { name: "Bathroom 2", x: 22, y: 53, width: 8, length: 4, height: 10, color: "#16A085" },
    ],
  },

  // ─── TWO-STORY TRADITIONAL HAVELI ───────────────────────────────────────────
  {
    id: "haveli-2story-30x60",
    name: "Traditional Haveli 2-Story 30×60",
    style: "traditional_haveli",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "Double-story Rajasthani Haveli with central Chowk, ornate upper-floor gallery (Jharokha), separate women's quarters (Zenana), guest reception (Diwan-e-Aam), and rooftop terrace (Chhajja).",
    rooms: [
      { name: "Main Gate (Pol) [G]", x: 10, y: 0, width: 10, length: 4, height: 14, color: "#B7950B" },
      { name: "Diwan-e-Aam [G]", x: 0, y: 4, width: 30, length: 12, height: 12, color: "#C0392B" },
      { name: "Chowk (Courtyard) [G]", x: 5, y: 16, width: 20, length: 16, height: 0, color: "#F9E79F" },
      { name: "Verandah East [G]", x: 0, y: 16, width: 5, length: 16, height: 10, color: "#D4AC0D" },
      { name: "Verandah West [G]", x: 25, y: 16, width: 5, length: 16, height: 10, color: "#D4AC0D" },
      { name: "Puja Ghar [G]", x: 0, y: 32, width: 8, length: 10, height: 11, color: "#F1C40F" },
      { name: "Rasoi [G]", x: 8, y: 32, width: 14, length: 10, height: 10, color: "#E67E22" },
      { name: "Bhandar [G]", x: 22, y: 32, width: 8, length: 6, height: 10, color: "#95A5A6" },
      { name: "Guest Room [G]", x: 0, y: 42, width: 15, length: 12, height: 10, color: "#2980B9" },
      { name: "Garage / Stable [G]", x: 15, y: 42, width: 15, length: 12, height: 10, color: "#7F8C8D" },
      { name: "Staircase [G]", x: 22, y: 32, width: 8, length: 10, height: 10, color: "#ABB2B9" },
      { name: "Jharokha Gallery [F1]", x: 5, y: 16, width: 20, length: 5, height: 6, color: "#B7950B" },
      { name: "Zenana Quarters [F1]", x: 0, y: 0, width: 20, length: 16, height: 12, color: "#9B59B6" },
      { name: "Diwan-e-Khas [F1]", x: 20, y: 0, width: 10, length: 16, height: 12, color: "#E74C3C" },
      { name: "Shayan Kaksh 1 [F1]", x: 0, y: 16, width: 15, length: 14, height: 11, color: "#8E44AD" },
      { name: "Shayan Kaksh 2 [F1]", x: 15, y: 16, width: 15, length: 14, height: 11, color: "#D35400" },
      { name: "Snan Grih 1 [F1]", x: 0, y: 30, width: 8, length: 6, height: 10, color: "#1ABC9C" },
      { name: "Snan Grih 2 [F1]", x: 8, y: 30, width: 8, length: 6, height: 10, color: "#16A085" },
      { name: "Roof Terrace (Chhajja) [F1]", x: 16, y: 30, width: 14, length: 8, height: 3, color: "#AED6F1" },
    ],
  },

  // ─── ONE-STORY COMPACT URBAN ─────────────────────────────────────────────────
  {
    id: "compact-urban-1story-20x30",
    name: "Compact Urban 1-Story 20×30",
    style: "compact_urban",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 30,
    description: "Smart 1-BHK single-story compact urban home optimized for small city plots. Multi-purpose spaces, hidden storage, modular kitchen, and rooftop garden access.",
    rooms: [
      { name: "Entry Porch", x: 6, y: 0, width: 8, length: 3, height: 9, color: "#BDC3C7" },
      { name: "Living + Dining", x: 0, y: 3, width: 20, length: 10, height: 9, color: "#3498DB" },
      { name: "Modular Kitchen", x: 0, y: 13, width: 10, length: 7, height: 9, color: "#E67E22" },
      { name: "Bedroom", x: 10, y: 13, width: 10, length: 9, height: 9, color: "#9B59B6" },
      { name: "Bathroom", x: 10, y: 22, width: 6, length: 5, height: 9, color: "#1ABC9C" },
      { name: "Utility / WC", x: 0, y: 20, width: 10, length: 5, height: 9, color: "#95A5A6" },
      { name: "Stair to Terrace", x: 16, y: 22, width: 4, length: 5, height: 9, color: "#ABB2B9" },
      { name: "Sit-out Terrace", x: 0, y: 25, width: 20, length: 5, height: 3, color: "#A9DFBF" },
    ],
  },

  // ─── TWO-STORY COMPACT URBAN ─────────────────────────────────────────────────
  {
    id: "compact-urban-2story-20x30",
    name: "Compact Urban 2-Story 20×30",
    style: "compact_urban",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 30,
    description: "Efficient two-story compact urban home for Indian city plots. Ground floor: living, kitchen, parking. First floor: 2 bedrooms + study. Rooftop terrace for outdoor living.",
    rooms: [
      { name: "Entry + Parking [G]", x: 0, y: 0, width: 10, length: 8, height: 9, color: "#7F8C8D" },
      { name: "Living Room [G]", x: 10, y: 0, width: 10, length: 12, height: 9, color: "#3498DB" },
      { name: "Kitchen [G]", x: 0, y: 8, width: 10, length: 9, height: 9, color: "#E67E22" },
      { name: "Pooja Nook [G]", x: 0, y: 17, width: 5, length: 5, height: 9, color: "#F1C40F" },
      { name: "Toilet [G]", x: 5, y: 17, width: 5, length: 5, height: 9, color: "#1ABC9C" },
      { name: "Staircase [G]", x: 10, y: 12, width: 5, length: 10, height: 9, color: "#ABB2B9" },
      { name: "Service Area [G]", x: 15, y: 12, width: 5, length: 10, height: 9, color: "#95A5A6" },
      { name: "Open Sit-Out [G]", x: 0, y: 22, width: 20, length: 8, height: 2, color: "#A9DFBF" },
      { name: "Master Bedroom [F1]", x: 0, y: 0, width: 12, length: 12, height: 9, color: "#9B59B6" },
      { name: "Master Bath [F1]", x: 12, y: 0, width: 8, length: 6, height: 9, color: "#45B39D" },
      { name: "Bedroom 2 [F1]", x: 0, y: 12, width: 12, length: 10, height: 9, color: "#E74C3C" },
      { name: "Study / WFH [F1]", x: 12, y: 6, width: 8, length: 10, height: 9, color: "#82E0AA" },
      { name: "Common Bath [F1]", x: 12, y: 16, width: 8, length: 6, height: 9, color: "#1ABC9C" },
      { name: "Roof Terrace [F1]", x: 0, y: 22, width: 20, length: 8, height: 2, color: "#AED6F1" },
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
  const rateMap: Record<string, number> = {
    modern: 1800,
    modern_minimalist: 1900,
    traditional_indian: 1500,
    traditional_haveli: 1700,
    compact_urban: 1600,
    luxury_villa: 2800,
    kerala_traditional: 1650,
    south_dravidian: 1600,
    northeast_tribal: 1200,
  };
  const ratePerSqFt = rateMap[template.style] ?? 1600;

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

// ─── LUXURY VILLA (COLONIAL / PALATIAL) ─────────────────────────────────────
const LUXURY_VILLA_TEMPLATES: DesignTemplate[] = [
  {
    id: "luxury-villa-40x60",
    name: "Heritage Luxury Villa 40×60",
    style: "luxury_villa",
    plotSize: "medium",
    plotWidth: 40,
    plotLength: 60,
    description: "Colonial-style palatial villa with grand portico, double-height foyer, formal drawing room, banquet hall, private library, and landscaped courtyard. Opulent interiors with marble flooring throughout.",
    rooms: [
      { name: "Grand Portico", x: 12, y: 0, width: 16, length: 6, height: 14, color: "#D4AC0D" },
      { name: "Double-Height Foyer", x: 10, y: 6, width: 20, length: 10, height: 18, color: "#BDC3C7" },
      { name: "Formal Drawing Room", x: 0, y: 6, width: 10, length: 20, height: 14, color: "#C0392B" },
      { name: "Banquet Hall / Dining", x: 30, y: 6, width: 10, length: 20, height: 14, color: "#E74C3C" },
      { name: "Private Library", x: 0, y: 26, width: 10, length: 12, height: 12, color: "#8E44AD" },
      { name: "Landscaped Courtyard", x: 10, y: 16, width: 20, length: 16, height: 0, color: "#A9DFBF" },
      { name: "Kitchen Suite", x: 30, y: 26, width: 10, length: 12, height: 12, color: "#E67E22" },
      { name: "Pantry & Staff Area", x: 30, y: 38, width: 10, length: 8, height: 10, color: "#95A5A6" },
      { name: "Master Bedroom Suite", x: 0, y: 38, width: 18, length: 14, height: 12, color: "#9B59B6" },
      { name: "Master Dressing Room", x: 0, y: 52, width: 10, length: 8, height: 10, color: "#A569BD" },
      { name: "Master Ensuite Bath", x: 10, y: 52, width: 8, length: 8, height: 10, color: "#1ABC9C" },
      { name: "Bedroom 2 Suite", x: 18, y: 38, width: 12, length: 12, height: 12, color: "#2980B9" },
      { name: "Bedroom 3 Suite", x: 18, y: 50, width: 12, length: 10, height: 12, color: "#3498DB" },
      { name: "Guest Room", x: 30, y: 46, width: 10, length: 14, height: 12, color: "#27AE60" },
    ],
  },
  {
    id: "luxury-villa-60x80",
    name: "Heritage Luxury Villa 60×80",
    style: "luxury_villa",
    plotSize: "large",
    plotWidth: 60,
    plotLength: 80,
    description: "Grand two-wing palatial estate with colonnade entrance, separate entertainment wing, home temple, private cinema, swimming pool terrace, staff quarters, and 5-car garage. Designed for elite Indian living.",
    rooms: [
      { name: "Colonnade Entrance", x: 20, y: 0, width: 20, length: 8, height: 16, color: "#D4AC0D" },
      { name: "Grand Foyer", x: 15, y: 8, width: 30, length: 12, height: 20, color: "#BDC3C7" },
      { name: "Formal Drawing Room", x: 0, y: 8, width: 15, length: 25, height: 16, color: "#C0392B" },
      { name: "Formal Dining Hall", x: 45, y: 8, width: 15, length: 25, height: 16, color: "#E74C3C" },
      { name: "Private Library & Study", x: 0, y: 33, width: 15, length: 15, height: 14, color: "#8E44AD" },
      { name: "Home Temple (Mandir)", x: 0, y: 48, width: 12, length: 15, height: 14, color: "#F1C40F" },
      { name: "Central Courtyard Pool", x: 15, y: 20, width: 30, length: 20, height: 0, color: "#AED6F1" },
      { name: "Entertainment Lounge", x: 15, y: 40, width: 30, length: 15, height: 14, color: "#E67E22" },
      { name: "Private Cinema Room", x: 45, y: 33, width: 15, length: 22, height: 12, color: "#2C3E50" },
      { name: "Kitchen Suite", x: 45, y: 55, width: 15, length: 15, height: 12, color: "#D35400" },
      { name: "Staff Quarters", x: 12, y: 48, width: 15, length: 15, height: 10, color: "#7F8C8D" },
      { name: "Master Bedroom Wing", x: 0, y: 63, width: 25, length: 17, height: 14, color: "#9B59B6" },
      { name: "Master Dressing Lounge", x: 25, y: 63, width: 10, length: 10, height: 12, color: "#A569BD" },
      { name: "Master Luxury Bath", x: 25, y: 73, width: 10, length: 7, height: 12, color: "#1ABC9C" },
      { name: "Bedroom Suite 2", x: 35, y: 63, width: 13, length: 17, height: 14, color: "#2980B9" },
      { name: "Bedroom Suite 3", x: 48, y: 63, width: 12, length: 17, height: 14, color: "#3498DB" },
      { name: "5-Car Garage", x: 0, y: 55, width: 20, length: 8, height: 14, color: "#ABB2B9" },
    ],
  },
];

(DESIGN_TEMPLATES as DesignTemplate[]).push(...LUXURY_VILLA_TEMPLATES);

// ─── KERALA TRADITIONAL (NALUKETTU / THARAVAD) ───────────────────────────────
const KERALA_TRADITIONAL_TEMPLATES: DesignTemplate[] = [
  {
    id: "kerala-traditional-20x40",
    name: "Kerala Nalukettu 20×40",
    style: "kerala_traditional",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 40,
    description: "Classic Kerala Nalukettu layout with central Nadumuttam (open courtyard), Poomukham entrance verandah, Adukala (kitchen) in the south-east, Puja room in the north-east, and Ara store. Teak wood pillars and sloped red Mangalore tile roof.",
    rooms: [
      { name: "Poomukham (Entrance Verandah)", x: 4, y: 0, width: 12, length: 5, height: 10, color: "#B7950B" },
      { name: "Vadakkini (North Room / Sitting)", x: 0, y: 5, width: 20, length: 10, height: 10, color: "#E74C3C" },
      { name: "Nadumuttam (Courtyard)", x: 4, y: 15, width: 12, length: 10, height: 0, color: "#A9DFBF" },
      { name: "Padinjarettam (West Room)", x: 0, y: 15, width: 4, length: 10, height: 10, color: "#D4AC0D" },
      { name: "Kizhakkethattu (East Room / Dining)", x: 16, y: 15, width: 4, length: 10, height: 10, color: "#E67E22" },
      { name: "Adukala (Kitchen)", x: 10, y: 25, width: 10, length: 8, height: 10, color: "#D35400" },
      { name: "Ara (Grain Store)", x: 0, y: 25, width: 10, length: 5, height: 10, color: "#95A5A6" },
      { name: "Puja Room (Thidappu)", x: 0, y: 30, width: 6, length: 6, height: 10, color: "#F1C40F" },
      { name: "Bedroom 1 (Thookkam)", x: 6, y: 33, width: 14, length: 7, height: 10, color: "#8E44AD" },
      { name: "Kuli Muri (Bathroom)", x: 14, y: 26, width: 6, length: 7, height: 9, color: "#1ABC9C" },
    ],
  },
  {
    id: "kerala-traditional-30x60",
    name: "Kerala Tharavad 30×60",
    style: "kerala_traditional",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "Spacious Kerala Tharavad (ancestral home) with four-wing Nalukettu around a central open courtyard, separate Adukala wing, Nalambalam prayer hall, paddy store, elephant yard, and traditional sloped Mangalore tile roof with carved wooden rafters.",
    rooms: [
      { name: "Padippura (Gateway)", x: 10, y: 0, width: 10, length: 4, height: 12, color: "#B7950B" },
      { name: "Poomukham (Entrance Hall)", x: 5, y: 4, width: 20, length: 7, height: 11, color: "#D4AC0D" },
      { name: "Vadakkini (North Wing)", x: 0, y: 11, width: 30, length: 10, height: 11, color: "#E74C3C" },
      { name: "Nadumuttam (Central Courtyard)", x: 6, y: 21, width: 18, length: 16, height: 0, color: "#A9DFBF" },
      { name: "Padinjarettam (West Wing)", x: 0, y: 21, width: 6, length: 16, height: 11, color: "#C0392B" },
      { name: "Kizhakkethattu (East Wing)", x: 24, y: 21, width: 6, length: 16, height: 11, color: "#E67E22" },
      { name: "Thekkini (South Wing / Sitting)", x: 0, y: 37, width: 30, length: 10, height: 11, color: "#8E44AD" },
      { name: "Adukala (Kitchen)", x: 18, y: 47, width: 12, length: 10, height: 10, color: "#D35400" },
      { name: "Nalambalam (Prayer Hall)", x: 0, y: 47, width: 10, length: 8, height: 11, color: "#F1C40F" },
      { name: "Ara (Paddy Store)", x: 0, y: 55, width: 8, length: 5, height: 10, color: "#95A5A6" },
      { name: "Master Bedroom (Thookkam)", x: 10, y: 47, width: 8, length: 13, height: 10, color: "#9B59B6" },
      { name: "Bedroom 2", x: 18, y: 57, width: 12, length: 3, height: 10, color: "#2980B9" },
      { name: "Bathroom 1 (Kuli Muri)", x: 8, y: 55, width: 10, length: 5, height: 9, color: "#1ABC9C" },
    ],
  },
];

// ─── SOUTH INDIAN DRAVIDIAN (CHETTINAD / TAMIL STYLE) ────────────────────────
const SOUTH_DRAVIDIAN_TEMPLATES: DesignTemplate[] = [
  {
    id: "south-dravidian-20x40",
    name: "South Indian Chettinad 20×40",
    style: "south_dravidian",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 40,
    description: "Authentic South Indian Chettinad layout with pillared Thinnai verandah, grand Saadham hall, inner Aynguradu (second hall), traditional Kottu kitchen in south-east, and Kolam entrance. Granite floors, Athangudi tiles, and terracotta roof.",
    rooms: [
      { name: "Thinnai (Pillared Verandah)", x: 2, y: 0, width: 16, length: 6, height: 10, color: "#B7950B" },
      { name: "Saadham (Grand Hall)", x: 0, y: 6, width: 20, length: 12, height: 11, color: "#C0392B" },
      { name: "Aynguradu (Inner Hall)", x: 0, y: 18, width: 20, length: 8, height: 10, color: "#E74C3C" },
      { name: "Mutram (Inner Courtyard)", x: 6, y: 26, width: 8, length: 6, height: 0, color: "#A9DFBF" },
      { name: "Kottu (Kitchen)", x: 14, y: 26, width: 6, length: 8, height: 10, color: "#D35400" },
      { name: "Ammanai (Dining Area)", x: 0, y: 26, width: 6, length: 8, height: 10, color: "#E67E22" },
      { name: "Bedroom 1 (Thookkam)", x: 0, y: 34, width: 12, length: 6, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 12, y: 34, width: 8, length: 6, height: 10, color: "#2980B9" },
      { name: "Puja Room (Thevar Kottam)", x: 14, y: 18, width: 6, length: 8, height: 10, color: "#F1C40F" },
      { name: "Bathroom (Kakkoos)", x: 0, y: 18, width: 4, length: 8, height: 9, color: "#1ABC9C" },
    ],
  },
  {
    id: "south-dravidian-30x60",
    name: "South Indian Dravidian 30×60",
    style: "south_dravidian",
    plotSize: "medium",
    plotWidth: 30,
    plotLength: 60,
    description: "Spacious South Indian Dravidian home inspired by Chettinad mansions. Features a grand Thinnai with sculpted granite pillars, large open Saadham, two inner courtyards, family puja shrine, formal dining hall, and 3 bedrooms. Athangudi tile floors and sloped Mangalore tile roof.",
    rooms: [
      { name: "Padithurai (Entrance Gate)", x: 10, y: 0, width: 10, length: 4, height: 12, color: "#B7950B" },
      { name: "Thinnai (Granite Verandah)", x: 2, y: 4, width: 26, length: 8, height: 11, color: "#D4AC0D" },
      { name: "Saadham (Grand Sitting Hall)", x: 0, y: 12, width: 30, length: 14, height: 12, color: "#C0392B" },
      { name: "First Mutram (Courtyard 1)", x: 8, y: 26, width: 14, length: 8, height: 0, color: "#A9DFBF" },
      { name: "Aynguradu (Inner Hall)", x: 0, y: 26, width: 8, length: 8, height: 10, color: "#E74C3C" },
      { name: "Puja Kottam (Shrine Room)", x: 22, y: 26, width: 8, length: 8, height: 11, color: "#F1C40F" },
      { name: "Ammanai (Dining Hall)", x: 0, y: 34, width: 14, length: 12, height: 10, color: "#E67E22" },
      { name: "Kottu (Kitchen)", x: 20, y: 34, width: 10, length: 12, height: 10, color: "#D35400" },
      { name: "Second Mutram (Courtyard 2)", x: 14, y: 34, width: 6, length: 12, height: 0, color: "#A9DFBF" },
      { name: "Master Bedroom (Thookkam)", x: 0, y: 46, width: 16, length: 14, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 16, y: 46, width: 14, length: 10, height: 10, color: "#2980B9" },
      { name: "Bedroom 3", x: 16, y: 56, width: 14, length: 4, height: 10, color: "#27AE60" },
      { name: "Bathroom 1", x: 0, y: 56, width: 8, length: 4, height: 9, color: "#1ABC9C" },
      { name: "Store (Samaan Kottam)", x: 8, y: 56, width: 8, length: 4, height: 9, color: "#95A5A6" },
    ],
  },
];

// Distinct South Indian residential concepts. These room blocks are conceptual,
// not sanctioned drawings; the dynamic generator scales them to the entered plot.
const SOUTH_INDIAN_TEMPLATES: DesignTemplate[] = [
  {
    id: "tamil-traditional-20x40", name: "Tamil Traditional 20×40",
    style: "tamil_traditional", plotSize: "small", plotWidth: 20, plotLength: 40,
    description: "Tamil family home with a shaded Thinnai at the entrance, living hall, compact Mutram for light and ventilation, a puja niche, and a rear kitchen. Kolam threshold and ventilated jaali suit the frontage.",
    rooms: [
      { name: "Thinnai (Shaded Sit-out)", x: 2, y: 0, width: 16, length: 5, height: 10, color: "#B7950B" },
      { name: "Living Hall", x: 0, y: 5, width: 20, length: 9, height: 10, color: "#C0392B" },
      { name: "Dining", x: 0, y: 14, width: 7, length: 10, height: 10, color: "#E67E22" },
      { name: "Mutram (Open Courtyard)", x: 7, y: 14, width: 7, length: 10, height: 0, color: "#A9DFBF" },
      { name: "Bedroom 1", x: 14, y: 14, width: 6, length: 10, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 0, y: 24, width: 10, length: 10, height: 10, color: "#2980B9" },
      { name: "Kitchen", x: 10, y: 24, width: 10, length: 10, height: 10, color: "#D35400" },
      { name: "Puja Niche", x: 0, y: 34, width: 6, length: 6, height: 10, color: "#F1C40F" },
      { name: "Washroom", x: 10, y: 34, width: 7, length: 6, height: 9, color: "#1ABC9C" },
    ],
  },
  {
    id: "south-courtyard-30x40", name: "South Indian Courtyard 30×40",
    style: "south_indian_courtyard", plotSize: "medium", plotWidth: 30, plotLength: 40,
    description: "A shaded South Indian home organised around an open central courtyard for daylight and airflow, with a protected entrance, connected dining, and a clear drainage route from the courtyard.",
    rooms: [
      { name: "Shaded Entrance Verandah", x: 4, y: 0, width: 22, length: 5, height: 10, color: "#B7950B" },
      { name: "Family Living", x: 0, y: 5, width: 30, length: 10, height: 10, color: "#C0392B" },
      { name: "Dining", x: 0, y: 15, width: 10, length: 10, height: 10, color: "#E67E22" },
      { name: "Open Courtyard", x: 10, y: 15, width: 10, length: 10, height: 0, color: "#A9DFBF" },
      { name: "Bedroom 1", x: 20, y: 15, width: 10, length: 10, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 0, y: 25, width: 12, length: 15, height: 10, color: "#2980B9" },
      { name: "Kitchen", x: 12, y: 25, width: 10, length: 10, height: 10, color: "#D35400" },
      { name: "Washroom", x: 22, y: 25, width: 8, length: 8, height: 9, color: "#1ABC9C" },
    ],
  },
  {
    id: "karnataka-traditional-20x40", name: "Karnataka Traditional 20×40",
    style: "karnataka_traditional", plotSize: "small", plotWidth: 20, plotLength: 40,
    description: "Karnataka-inspired family home with a Jagali sit-out, practical hall, local stone or laterite accent, and a small ventilating court. Shaded openings and rainwater detailing suit local climate.",
    rooms: [
      { name: "Jagali (Entrance Sit-out)", x: 2, y: 0, width: 16, length: 5, height: 10, color: "#B7950B" },
      { name: "Living Hall", x: 0, y: 5, width: 20, length: 10, height: 10, color: "#C0392B" },
      { name: "Dining", x: 0, y: 15, width: 12, length: 9, height: 10, color: "#E67E22" },
      { name: "Light Court", x: 12, y: 15, width: 8, length: 9, height: 0, color: "#A9DFBF" },
      { name: "Bedroom 1", x: 0, y: 24, width: 10, length: 10, height: 10, color: "#8E44AD" },
      { name: "Kitchen", x: 10, y: 24, width: 10, length: 10, height: 10, color: "#D35400" },
      { name: "Bedroom 2", x: 0, y: 34, width: 12, length: 6, height: 10, color: "#2980B9" },
      { name: "Washroom", x: 12, y: 34, width: 8, length: 6, height: 9, color: "#1ABC9C" },
    ],
  },
  {
    id: "andhra-telangana-20x40", name: "Andhra / Telangana Traditional 20×40",
    style: "andhra_telangana_traditional", plotSize: "small", plotWidth: 20, plotLength: 40,
    description: "A compact Deccan family home with an Arugu entrance ledge, shaded verandah, screened west-facing openings, a family hall, and durable stone/plaster finishes for hot seasons.",
    rooms: [
      { name: "Arugu & Verandah", x: 2, y: 0, width: 16, length: 5, height: 10, color: "#B7950B" },
      { name: "Family Hall", x: 0, y: 5, width: 20, length: 10, height: 10, color: "#C0392B" },
      { name: "Bedroom 1", x: 0, y: 15, width: 10, length: 10, height: 10, color: "#8E44AD" },
      { name: "Dining", x: 10, y: 15, width: 10, length: 10, height: 10, color: "#E67E22" },
      { name: "Kitchen", x: 0, y: 25, width: 10, length: 9, height: 10, color: "#D35400" },
      { name: "Bedroom 2", x: 10, y: 25, width: 10, length: 9, height: 10, color: "#2980B9" },
      { name: "Washroom", x: 0, y: 34, width: 7, length: 6, height: 9, color: "#1ABC9C" },
      { name: "Utility / Light Court", x: 10, y: 34, width: 10, length: 6, height: 0, color: "#A9DFBF" },
    ],
  },
  {
    id: "contemporary-south-30x40", name: "Contemporary South Indian 30×40",
    style: "contemporary_south_indian", plotSize: "medium", plotWidth: 30, plotLength: 40,
    description: "Contemporary South Indian home with a shaded entry and car porch, restrained local-stone accent, cross-ventilated family spaces, practical chajjas, and a roof designed for heat and rain protection.",
    rooms: [
      { name: "Car Porch", x: 0, y: 0, width: 12, length: 14, height: 0, color: "#95A5A6" },
      { name: "Shaded Sit-out", x: 12, y: 0, width: 18, length: 5, height: 10, color: "#B7950B" },
      { name: "Living Hall", x: 12, y: 5, width: 18, length: 9, height: 10, color: "#C0392B" },
      { name: "Dining", x: 0, y: 14, width: 16, length: 10, height: 10, color: "#E67E22" },
      { name: "Bedroom 1", x: 16, y: 14, width: 14, length: 12, height: 10, color: "#8E44AD" },
      { name: "Kitchen", x: 0, y: 24, width: 12, length: 10, height: 10, color: "#D35400" },
      { name: "Washroom", x: 12, y: 24, width: 4, length: 8, height: 9, color: "#1ABC9C" },
      { name: "Bedroom 2", x: 16, y: 26, width: 14, length: 14, height: 10, color: "#2980B9" },
      { name: "Utility", x: 0, y: 34, width: 12, length: 6, height: 9, color: "#A9DFBF" },
    ],
  },
];

// ─── NORTH EAST INDIA (ASSAM / MEGHALAYA / SIKKIM TRIBAL) ────────────────────
const NORTHEAST_TRIBAL_TEMPLATES: DesignTemplate[] = [
  {
    id: "northeast-tribal-20x30",
    name: "Assam Stilt Home 20×30",
    style: "northeast_tribal",
    plotSize: "small",
    plotWidth: 20,
    plotLength: 30,
    description: "Traditional North East Indian stilt home (Chang Ghar) inspired by Assamese and Bodo architecture. Raised bamboo-and-wood platform, open verandah (Bari), community hall, kitchen with hearth, and grain store. Sloped thatched/CGI sheet roof for heavy rainfall.",
    rooms: [
      { name: "Stilt Base & Ladder Entry", x: 6, y: 0, width: 8, length: 4, height: 6, color: "#7F8C8D" },
      { name: "Bari (Open Verandah)", x: 0, y: 4, width: 20, length: 6, height: 8, color: "#D4AC0D" },
      { name: "Ghar (Main Living Area)", x: 0, y: 10, width: 12, length: 10, height: 9, color: "#E74C3C" },
      { name: "Bhet Ghar (Guest / Community Hall)", x: 12, y: 10, width: 8, length: 10, height: 9, color: "#C0392B" },
      { name: "Rannaghor (Kitchen + Hearth)", x: 0, y: 20, width: 10, length: 8, height: 9, color: "#D35400" },
      { name: "Aita Ghor (Elder's Bedroom)", x: 10, y: 20, width: 10, length: 8, height: 9, color: "#8E44AD" },
      { name: "Gola (Grain Store)", x: 0, y: 27, width: 8, length: 3, height: 9, color: "#95A5A6" },
      { name: "Toiletry Block", x: 14, y: 27, width: 6, length: 3, height: 8, color: "#1ABC9C" },
    ],
  },
  {
    id: "northeast-tribal-25x50",
    name: "North East Hill Home 25×50",
    style: "northeast_tribal",
    plotSize: "medium",
    plotWidth: 25,
    plotLength: 50,
    description: "Contemporary North East Indian hill home blending traditional Assamese Chang Ghar stilt principles with modern comforts. Features a panoramic verandah, community living hall, separate kitchen wing with traditional Chullah, 3 bedrooms, a prayer corner, and a bamboo-garden terrace. Suited to the hilly terrain of Sikkim and Meghalaya.",
    rooms: [
      { name: "Chang (Stilt Platform Entrance)", x: 8, y: 0, width: 9, length: 5, height: 6, color: "#7F8C8D" },
      { name: "Bari (Panoramic Verandah)", x: 0, y: 5, width: 25, length: 7, height: 9, color: "#D4AC0D" },
      { name: "Sitting Hall (Bhet Ghar)", x: 0, y: 12, width: 14, length: 12, height: 10, color: "#E74C3C" },
      { name: "Prayer Corner (Dev Ghor)", x: 14, y: 12, width: 11, length: 7, height: 10, color: "#F1C40F" },
      { name: "Dining (Khabar Ghor)", x: 14, y: 19, width: 11, length: 5, height: 10, color: "#E67E22" },
      { name: "Rannaghor (Kitchen + Hearth)", x: 0, y: 24, width: 12, length: 10, height: 9, color: "#D35400" },
      { name: "Aita Ghor (Master Bedroom)", x: 12, y: 24, width: 13, length: 10, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2", x: 0, y: 34, width: 12, length: 10, height: 9, color: "#2980B9" },
      { name: "Bedroom 3", x: 12, y: 34, width: 13, length: 10, height: 9, color: "#27AE60" },
      { name: "Gola (Grain & Store)", x: 0, y: 44, width: 8, length: 6, height: 9, color: "#95A5A6" },
      { name: "Bathroom 1", x: 8, y: 44, width: 8, length: 3, height: 9, color: "#1ABC9C" },
      { name: "Bamboo Garden Terrace", x: 16, y: 44, width: 9, length: 6, height: 3, color: "#A9DFBF" },
    ],
  },
];

// ─── RAJASTHANI HAVELI ────────────────────────────────────────────────────────
const RAJASTHANI_HAVELI_TEMPLATES: DesignTemplate[] = [
  {
    id: "rajasthani-haveli-25x45",
    name: "Rajasthani Haveli 25×45",
    style: "rajasthani_haveli",
    plotSize: "medium",
    plotWidth: 25,
    plotLength: 45,
    description: "Classic Rajasthani Haveli with arched Darwaza (gate), open Chowk (central courtyard) surrounded by ornate jharokha-windowed rooms, Baithak sitting hall, Zenana inner chamber, and Pooja Mandir in the north-east corner. Lime-plaster walls with hand-carved stone jaali.",
    rooms: [
      { name: "Darwaza (Entrance Gate)", x: 8, y: 0,  width: 9,  length: 4,  height: 12, color: "#B7950B" },
      { name: "Deodhi (Gate Lobby)",     x: 6, y: 4,  width: 13, length: 5,  height: 10, color: "#D4AC0D" },
      { name: "Baithak (Outer Sitting)", x: 0, y: 4,  width: 6,  length: 10, height: 10, color: "#C0392B" },
      { name: "Rasoi (Kitchen)",         x: 19,y: 4,  width: 6,  length: 10, height: 10, color: "#E67E22" },
      { name: "Chowk (Courtyard)",       x: 5, y: 9,  width: 15, length: 14, height: 0,  color: "#A9DFBF" },
      { name: "Kotha (West Gallery)",    x: 0, y: 9,  width: 5,  length: 14, height: 10, color: "#E8DAEF" },
      { name: "Kotha (East Gallery)",    x: 20,y: 9,  width: 5,  length: 14, height: 10, color: "#E8DAEF" },
      { name: "Zenana (Inner Chamber)",  x: 0, y: 23, width: 14, length: 10, height: 10, color: "#D7BDE2" },
      { name: "Baradari (Pavilion)",     x: 14,y: 23, width: 11, length: 10, height: 10, color: "#FDEBD0" },
      { name: "Pooja Mandir",            x: 0, y: 33, width: 7,  length: 8,  height: 10, color: "#F1C40F" },
      { name: "Shayan Kaksh (Bedroom1)", x: 7, y: 33, width: 10, length: 8,  height: 10, color: "#8E44AD" },
      { name: "Bedroom 2",               x: 17,y: 33, width: 8,  length: 8,  height: 10, color: "#2980B9" },
      { name: "Paana Ghar (Water Area)", x: 0, y: 41, width: 8,  length: 4,  height: 8,  color: "#5DADE2" },
      { name: "Bathroom",                x: 17,y: 41, width: 8,  length: 4,  height: 9,  color: "#1ABC9C" },
    ],
  },
];

// ─── MARATHI WADA (JOINT FAMILY HOME) ────────────────────────────────────────
const MARATHI_WADA_TEMPLATES: DesignTemplate[] = [
  {
    id: "marathi-wada-30x55",
    name: "Marathi Wada 30×55",
    style: "marathi_wada",
    plotSize: "large",
    plotWidth: 30,
    plotLength: 55,
    description: "Traditional Maharashtrian multi-generational Wada with front Oti (porch), central Angan (courtyard) for family gatherings, Devghar (puja room) in the north-east per Vastu, Swayampakghar (kitchen) with separate Jevankhar (dining), and side Osari covered verandahs. Built for joint families with 3+ bedrooms.",
    rooms: [
      { name: "Oti (Entrance Porch)",        x: 8,  y: 0,  width: 14, length: 5,  height: 10, color: "#D4AC0D" },
      { name: "Devghar (Puja Room)",          x: 0,  y: 5,  width: 8,  length: 8,  height: 10, color: "#F1C40F" },
      { name: "Baithak (Sitting Room)",       x: 8,  y: 5,  width: 16, length: 8,  height: 10, color: "#C0392B" },
      { name: "Swayampakghar (Kitchen)",      x: 24, y: 5,  width: 6,  length: 8,  height: 10, color: "#E67E22" },
      { name: "Osari West (Verandah)",        x: 0,  y: 13, width: 6,  length: 18, height: 9,  color: "#F5CBA7" },
      { name: "Angan (Central Courtyard)",   x: 6,  y: 13, width: 18, length: 18, height: 0,  color: "#A9DFBF" },
      { name: "Osari East (Verandah)",        x: 24, y: 13, width: 6,  length: 18, height: 9,  color: "#F5CBA7" },
      { name: "Jevankhar (Dining Room)",      x: 0,  y: 31, width: 14, length: 10, height: 10, color: "#E8A838" },
      { name: "Dhalai Kholi (Store)",         x: 14, y: 31, width: 8,  length: 10, height: 9,  color: "#95A5A6" },
      { name: "Bathroom / Toilet Block",      x: 22, y: 31, width: 8,  length: 10, height: 9,  color: "#1ABC9C" },
      { name: "Bedroom 1 (Master)",           x: 0,  y: 41, width: 14, length: 12, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2",                    x: 14, y: 41, width: 9,  length: 12, height: 10, color: "#2980B9" },
      { name: "Bedroom 3",                    x: 23, y: 41, width: 7,  length: 12, height: 10, color: "#27AE60" },
      { name: "Wash Area / Utility",          x: 0,  y: 53, width: 30, length: 2,  height: 8,  color: "#BDC3C7" },
    ],
  },
];

// ─── GOAN COLONIAL (PORTUGUESE-INFLUENCED) ───────────────────────────────────
const GOAN_COLONIAL_TEMPLATES: DesignTemplate[] = [
  {
    id: "goan-colonial-28x50",
    name: "Goan Colonial 28×50",
    style: "goan_colonial",
    plotSize: "large",
    plotWidth: 28,
    plotLength: 50,
    description: "Classic Goan Portuguese-influenced home featuring a colonnaded Balcao (front porch) for evening sitting, grand Sala (living hall) with high ceilings, symmetrical facade with large casement windows, a Kapel (oratory chapel), Cozinha (kitchen) at the rear, and a Jardim (walled garden). Lime-washed ochre walls with terracotta tiling.",
    rooms: [
      { name: "Balcao (Front Porch)",      x: 4,  y: 0,  width: 20, length: 6,  height: 10, color: "#D4AC0D" },
      { name: "Sala (Grand Living Hall)",  x: 0,  y: 6,  width: 28, length: 12, height: 12, color: "#C0392B" },
      { name: "Kapel (Chapel/Oratory)",    x: 0,  y: 18, width: 8,  length: 10, height: 10, color: "#F1C40F" },
      { name: "Corredor (Passage Hall)",   x: 8,  y: 18, width: 12, length: 10, height: 10, color: "#FDEBD0" },
      { name: "Quarto 1 (Master Bedrm)",   x: 20, y: 18, width: 8,  length: 10, height: 10, color: "#8E44AD" },
      { name: "Varanda (Side Terrace)",    x: 0,  y: 28, width: 8,  length: 10, height: 6,  color: "#A9DFBF" },
      { name: "Cozinha (Kitchen)",         x: 8,  y: 28, width: 12, length: 10, height: 10, color: "#E67E22" },
      { name: "Despensa (Larder/Store)",   x: 20, y: 28, width: 8,  length: 10, height: 9,  color: "#95A5A6" },
      { name: "Quarto 2 (Bedroom 2)",      x: 0,  y: 38, width: 14, length: 8,  height: 10, color: "#2980B9" },
      { name: "Quarto 3 (Bedroom 3)",      x: 14, y: 38, width: 14, length: 8,  height: 10, color: "#27AE60" },
      { name: "Casa de Banho (Bathroom)",  x: 0,  y: 46, width: 10, length: 4,  height: 9,  color: "#1ABC9C" },
      { name: "Jardim (Walled Garden)",    x: 10, y: 46, width: 18, length: 4,  height: 0,  color: "#52BE80" },
    ],
  },
];

// ─── BENGALI TRADITIONAL (THAKUR BARI / DALAN STYLE) ─────────────────────────
const BENGALI_TRADITIONAL_TEMPLATES: DesignTemplate[] = [
  {
    id: "bengali-traditional-28x50",
    name: "Bengali Dalan Bari 28×50",
    style: "bengali_traditional",
    plotSize: "large",
    plotWidth: 28,
    plotLength: 50,
    description: "Traditional West Bengali Dalan Bari (pillared house) layout with a classical Dalan (columned entrance hall), Thakur Ghor (deity room) in the north-east per Vastu, open Uthon (central courtyard), formal Baitak Khana (drawing room), Ranna Ghor (traditional kitchen), and Antormahal (inner private chambers). Terracotta ornamentation and lime-plaster finish.",
    rooms: [
      { name: "Dalan (Pillared Entrance)",  x: 4,  y: 0,  width: 20, length: 6,  height: 11, color: "#B7950B" },
      { name: "Thakur Ghor (Deity Room)",   x: 0,  y: 6,  width: 8,  length: 10, height: 11, color: "#F1C40F" },
      { name: "Baitak Khana (Sitting Rm)",  x: 8,  y: 6,  width: 20, length: 10, height: 11, color: "#C0392B" },
      { name: "Antormahal (Inner Hall)",    x: 0,  y: 16, width: 8,  length: 12, height: 10, color: "#D7BDE2" },
      { name: "Uthon (Open Courtyard)",     x: 8,  y: 16, width: 14, length: 12, height: 0,  color: "#A9DFBF" },
      { name: "Ranna Ghor (Kitchen)",       x: 22, y: 16, width: 6,  length: 12, height: 10, color: "#E67E22" },
      { name: "Khabar Ghor (Dining)",       x: 0,  y: 28, width: 12, length: 10, height: 10, color: "#E8A838" },
      { name: "Bathroom (Snan Ghor)",       x: 12, y: 28, width: 8,  length: 10, height: 9,  color: "#1ABC9C" },
      { name: "Shajan Ghor (Bedroom 1)",    x: 20, y: 28, width: 8,  length: 10, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2",                  x: 0,  y: 38, width: 14, length: 12, height: 10, color: "#2980B9" },
      { name: "Bedroom 3",                  x: 14, y: 38, width: 14, length: 12, height: 10, color: "#27AE60" },
    ],
  },
];

// ─── HIMACHALI WOOD (KATH-KUNI MOUNTAIN ARCHITECTURE) ────────────────────────
const HIMACHALI_WOOD_TEMPLATES: DesignTemplate[] = [
  {
    id: "himachali-wood-22x40",
    name: "Himachali Kath-Kuni 22×40",
    style: "himachali_wood",
    plotSize: "medium",
    plotWidth: 22,
    plotLength: 40,
    description: "Traditional Himachali mountain home built with the Kath-Kuni (interlocking timber and stone) technique. Features a Deorhri (entrance lobby), Kothi (grain/fodder store) on the ground level, large Baithak (family room), separate kitchen with Chullah hearth, Pooja room in north-east, and a wooden Baithak Balcony (upper gallery) facing the valley. Sloped CGI/slate roof for heavy snow loads.",
    rooms: [
      { name: "Deorhri (Entrance Lobby)",   x: 6,  y: 0,  width: 10, length: 5,  height: 10, color: "#7F8C8D" },
      { name: "Kothi (Store / Fodder)",      x: 0,  y: 5,  width: 8,  length: 10, height: 9,  color: "#95A5A6" },
      { name: "Baithak (Living Room)",       x: 8,  y: 5,  width: 14, length: 10, height: 10, color: "#E74C3C" },
      { name: "Rasoi (Kitchen + Chullah)",   x: 0,  y: 15, width: 9,  length: 10, height: 10, color: "#E67E22" },
      { name: "Pooja Kaksh (Prayer Room)",   x: 13, y: 15, width: 9,  length: 10, height: 10, color: "#F1C40F" },
      { name: "Bathroom / Wet Area",         x: 9,  y: 15, width: 4,  length: 10, height: 9,  color: "#1ABC9C" },
      { name: "Bedroom 1 (Master)",          x: 0,  y: 25, width: 12, length: 10, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2",                   x: 12, y: 25, width: 10, length: 10, height: 10, color: "#2980B9" },
      { name: "Lakri Kothi (Wood Store)",    x: 0,  y: 35, width: 9,  length: 5,  height: 8,  color: "#6D4C41" },
      { name: "Baithak Balcony (Terrace)",   x: 9,  y: 35, width: 13, length: 5,  height: 4,  color: "#A9DFBF" },
    ],
  },
];

// ─── CHETTINAD GRAND MANSION ──────────────────────────────────────────────────
const CHETTINAD_MANSION_TEMPLATES: DesignTemplate[] = [
  {
    id: "chettinad-mansion-45x75",
    name: "Chettinad Grand Mansion 45×75",
    style: "chettinad_mansion",
    plotSize: "large",
    plotWidth: 45,
    plotLength: 75,
    description: "Grand Chettinad Nagarathar mansion (Aathangudi tile floors, Burmese teak pillars, Belgian glass windows) with a raised Thinnai (street verandah), double-height Oor Thinnai (outer hall), two open Mutrams (inner courtyards), a Pillayar Koil (deity shrine), Seiyal Illam (traditional kitchen) with wood-fired Agni-kundham, grand Sappadu Illam (dining hall) for 30+ guests, and 4 Arais (bedrooms). Lime-plaster walls with hand-painted Kolam motifs.",
    rooms: [
      { name: "Thinnai (Street Verandah)",    x: 5,  y: 0,  width: 35, length: 7,  height: 11, color: "#B7950B" },
      { name: "Oor Thinnai (Outer Hall)",     x: 0,  y: 7,  width: 45, length: 10, height: 13, color: "#D4AC0D" },
      { name: "Pillayar Koil (Shrine Room)",  x: 0,  y: 17, width: 9,  length: 14, height: 11, color: "#F1C40F" },
      { name: "First Mutram (Courtyard 1)",   x: 9,  y: 17, width: 27, length: 14, height: 0,  color: "#A9DFBF" },
      { name: "Karaikku (Office/Store)",      x: 36, y: 17, width: 9,  length: 14, height: 10, color: "#95A5A6" },
      { name: "Nadumuttam (Central Hall)",    x: 0,  y: 31, width: 45, length: 12, height: 12, color: "#C0392B" },
      { name: "Seiyal Illam (Kitchen)",       x: 0,  y: 43, width: 18, length: 12, height: 10, color: "#D35400" },
      { name: "Sappadu Illam (Dining Hall)",  x: 18, y: 43, width: 27, length: 12, height: 11, color: "#E67E22" },
      { name: "Second Mutram (Courtyard 2)", x: 11, y: 55, width: 23, length: 10, height: 0,  color: "#A9DFBF" },
      { name: "Bedroom 1 / Master Arai",      x: 0,  y: 55, width: 11, length: 12, height: 10, color: "#8E44AD" },
      { name: "Bedroom 2 (Arai)",             x: 34, y: 55, width: 11, length: 12, height: 10, color: "#2980B9" },
      { name: "Bedroom 3 (Arai)",             x: 0,  y: 67, width: 15, length: 8,  height: 10, color: "#27AE60" },
      { name: "Thottil Illam (Baby Room)",    x: 15, y: 67, width: 15, length: 8,  height: 10, color: "#F9EBEA" },
      { name: "Bedroom 4 (Arai)",             x: 30, y: 67, width: 15, length: 8,  height: 10, color: "#F39C12" },
    ],
  },
];

(DESIGN_TEMPLATES as DesignTemplate[]).push(
  ...KERALA_TRADITIONAL_TEMPLATES,
  ...SOUTH_DRAVIDIAN_TEMPLATES,
  ...SOUTH_INDIAN_TEMPLATES,
  ...NORTHEAST_TRIBAL_TEMPLATES,
  ...RAJASTHANI_HAVELI_TEMPLATES,
  ...MARATHI_WADA_TEMPLATES,
  ...GOAN_COLONIAL_TEMPLATES,
  ...BENGALI_TRADITIONAL_TEMPLATES,
  ...HIMACHALI_WOOD_TEMPLATES,
  ...CHETTINAD_MANSION_TEMPLATES,
);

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
    modern_minimalist: "modern_minimalist",
    traditional_haveli: "traditional_haveli",
    luxury_villa: "luxury_villa",
    kerala_traditional: "kerala_traditional",
    south_dravidian: "south_dravidian",
    tamil_traditional: "tamil_traditional",
    south_indian_courtyard: "south_indian_courtyard",
    karnataka_traditional: "karnataka_traditional",
    andhra_telangana_traditional: "andhra_telangana_traditional",
    contemporary_south_indian: "contemporary_south_indian",
    northeast_tribal: "northeast_tribal",
    rajasthani_haveli: "rajasthani_haveli",
    marathi_wada: "marathi_wada",
    goan_colonial: "goan_colonial",
    bengali_traditional: "bengali_traditional",
    himachali_wood: "himachali_wood",
    chettinad_mansion: "chettinad_mansion",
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

// ── Soil / Geotechnical Data ──────────────────────────────────────────────────

export interface SoilInfo {
  label: string;
  foundation: string;
  depth: string;
  bearing: string;
  warnings: string[];
  costImpact: string;
  description: string;
}

const UNVERIFIED_SOIL_EXAMPLES: Record<string, SoilInfo> = {
  clay: {
    label: "Clay Soil",
    foundation: "Raft Foundation or Pile Foundation",
    depth: "4.5 – 6 ft below GL",
    bearing: "5 – 10 T/m²",
    warnings: [
      "Seasonal shrink-swell movement can crack walls",
      "Mandatory waterproofing membrane required",
      "Anti-heave grade beams strongly recommended",
    ],
    costImpact: "+12–18% over standard construction cost",
    description:
      "Clay soil is common across the Deccan Plateau, Gangetic plains, and coastal regions. High plasticity causes movement with moisture changes — requires specialist foundation design.",
  },
  sandy: {
    label: "Sandy Soil",
    foundation: "Spread Footing with deeper embedment or Pile Foundation",
    depth: "5 – 7 ft below GL",
    bearing: "10 – 20 T/m²",
    warnings: [
      "Poor cohesion under loads — dense compaction layer required",
      "Susceptible to liquefaction in seismic zones",
      "Verify bearing with plate load test before starting",
    ],
    costImpact: "+8–12% over standard cost",
    description:
      "Sandy soils are common in coastal Maharashtra, Rajasthan desert fringes, and river banks. Good drainage but poor load bearing without ground improvement.",
  },
  rocky: {
    label: "Rocky / Hard Rock",
    foundation: "Shallow Spread Footing — ideal for construction",
    depth: "2 – 3 ft below GL",
    bearing: "80 – 200+ T/m²",
    warnings: [
      "Rock cutting increases excavation cost",
      "Blasting may be required for deep utility trenches",
    ],
    costImpact: "−5% foundation cost (but +10% excavation blasting)",
    description:
      "Rocky substrata provide the highest bearing capacity. Common in parts of Karnataka, Jharkhand, and Himachal Pradesh. Best soil type for heavy construction.",
  },
  loamy: {
    label: "Loamy Soil",
    foundation: "Isolated Footing (Standard)",
    depth: "3 – 4 ft below GL",
    bearing: "15 – 25 T/m²",
    warnings: ["Excellent for construction with proper drainage management"],
    costImpact: "Standard cost — no additional measures needed",
    description:
      "Loamy soil is ideal — well-draining, stable, with high bearing capacity. Common in Punjab, Haryana, and Karnataka plateaus. Most cost-effective construction soil.",
  },
  black_cotton: {
    label: "Black Cotton Soil (Regur)",
    foundation: "Under-Reamed Pile Foundation — mandatory per IS 2911",
    depth: "6 – 12 ft pile depth",
    bearing: "4 – 8 T/m²",
    warnings: [
      "CRITICAL: Highly expansive — cracks in summer, swells in monsoon",
      "Direct strip/pad footings strictly NOT recommended",
      "Under-reamed piles mandatory — no exceptions",
      "Grade beams must interconnect all pile caps",
    ],
    costImpact: "+20–30% over standard foundation cost",
    description:
      "Black cotton (vertisol) soil is widespread in Vidarbha, Marathwada, parts of Andhra, and Karnataka. Extremely challenging — has the highest volume change index of any Indian soil type.",
  },
  red_laterite: {
    label: "Red / Laterite Soil",
    foundation: "Isolated Footing with anti-corrosion treatment",
    depth: "3.5 – 5 ft below GL",
    bearing: "15 – 30 T/m²",
    warnings: [
      "High iron content aggressively corrodes reinforcement — use epoxy-coated or galvanized rebar",
      "Good drainage but prone to erosion on slopes",
    ],
    costImpact: "+5% for corrosion protection measures",
    description:
      "Laterite soils are found across Kerala, Goa, coastal Karnataka, and parts of Odisha. Good bearing capacity but aggressive soil chemistry requires protective steel treatments.",
  },
  alluvial: {
    label: "Alluvial / Delta Soil",
    foundation: "Raft Foundation or Bored Pile Foundation",
    depth: "5 – 8 ft (varies with water table depth)",
    bearing: "8 – 18 T/m²",
    warnings: [
      "High water table — basement waterproofing critical",
      "Differential settlement risk — geotechnical survey mandatory",
      "Liquefaction risk in seismic zones near rivers",
    ],
    costImpact: "+15–20% for waterproofing and deep foundation",
    description:
      "Alluvial deposits in river deltas (Ganga, Krishna, Godavari, Kaveri) and flood plains. Variable bearing capacity across short distances — always do detailed soil testing.",
  },
  silty: {
    label: "Silty Soil",
    foundation: "Raft Foundation with ground improvement (lime/cement stabilization)",
    depth: "4.5 – 6 ft below GL",
    bearing: "6 – 12 T/m²",
    warnings: [
      "Susceptible to liquefaction under dynamic loads",
      "Requires soil stabilization before construction",
      "Ensure positive drainage slope away from building",
    ],
    costImpact: "+10–15% for ground improvement works",
    description:
      "Silty soils occur near river valleys and lake beds. Fine particle size leads to poor drainage and stability under loading without improvement.",
  },
  gravelly: {
    label: "Gravelly Soil",
    foundation: "Shallow Spread Footing — excellent bearing",
    depth: "2.5 – 4 ft below GL",
    bearing: "25 – 50 T/m²",
    warnings: [
      "Excavation may require rock-breaking equipment in dense zones",
    ],
    costImpact: "Standard cost — very favourable for construction",
    description:
      "Gravelly soils have excellent drainage and bearing capacity. Common in alluvial fans, hilly terrains of North India, and riverbeds. Second best after rocky soil.",
  },
  murrum: {
    label: "Murrum (Decomposed Rock)",
    foundation: "Isolated Footing — good bearing capacity",
    depth: "3 – 5 ft below GL",
    bearing: "20 – 40 T/m²",
    warnings: [
      "Verify consistent murrum depth before finalizing footing level",
      "Can become unstable if water seeps into weathered shear zones",
    ],
    costImpact: "Standard to +5% depending on depth uniformity",
    description:
      "Murrum is weathered granite/basalt — very common across the Deccan plateau (Maharashtra, Karnataka, Andhra Pradesh). Excellent for most residential constructions.",
  },
};

// A user-selected soil category is not a geotechnical investigation. Do not
// expose the illustrative legacy bearing/depth/foundation figures as site data.
export const SOIL_DATA: Record<string, SoilInfo> = Object.fromEntries(
  Object.entries(UNVERIFIED_SOIL_EXAMPLES).map(([key, example]) => [
    key,
    {
      label: example.label,
      foundation: "To be designed after a site-specific soil investigation",
      depth: "Not determined",
      bearing: "Not measured",
      warnings: ["Obtain a geotechnical report and licensed structural design before construction."],
      costImpact: "Cannot be determined from soil type alone",
      description: "Soil description is user-selected and unverified; bearing, groundwater and settlement require testing.",
    },
  ]),
);

// ── Dynamic template generator — scales any base template to exact plot dims ──

const STYLE_DISPLAY_NAMES: Record<string, string> = {
  modern: "Modern Villa",
  modern_minimalist: "Modern Minimalist",
  traditional_indian: "Traditional Indian",
  traditional_haveli: "Traditional Haveli",
  compact_urban: "Urban Compact",
  luxury_villa: "Luxury Villa",
  kerala_traditional: "Kerala Nalukettu",
  south_dravidian: "South Dravidian",
  tamil_traditional: "Tamil Traditional",
  south_indian_courtyard: "South Indian Courtyard",
  karnataka_traditional: "Karnataka Traditional",
  andhra_telangana_traditional: "Andhra / Telangana Traditional",
  contemporary_south_indian: "Contemporary South Indian",
  northeast_tribal: "Northeast Tribal",
  rajasthani_haveli: "Rajasthani Haveli",
  marathi_wada: "Marathi Wada",
  goan_colonial: "Goan Colonial",
  bengali_traditional: "Bengali Dalan Bari",
  himachali_wood: "Himachali Kath-Kuni",
  chettinad_mansion: "Chettinad Mansion",
};

export function isSupportedStyle(style: string): boolean {
  return Object.prototype.hasOwnProperty.call(STYLE_DISPLAY_NAMES, style);
}

export function generateDynamicTemplate(
  plotWidth: number,
  plotLength: number,
  style: string,
): DesignTemplate {
  const base = findBestTemplate(plotWidth, plotLength, style);
  const sx = plotWidth / base.plotWidth;
  const sz = plotLength / base.plotLength;
  const area = plotWidth * plotLength;

  let plotSize = "small";
  if (area > 3600) plotSize = "very-large";
  else if (area > 1800) plotSize = "large";
  else if (area > 900) plotSize = "medium";

  return {
    ...base,
    id: `dynamic-${style}-${plotWidth}x${plotLength}`,
    name: `${STYLE_DISPLAY_NAMES[style] ?? "Custom Home"} ${plotWidth}×${plotLength}`,
    plotWidth,
    plotLength,
    plotSize,
    rooms: base.rooms.map((r) => ({
      ...r,
      x: Math.round(r.x * sx * 10) / 10,
      y: Math.round(r.y * sz * 10) / 10,
      width: Math.round(r.width * sx * 10) / 10,
      length: Math.round(r.length * sz * 10) / 10,
    })),
  };
}
