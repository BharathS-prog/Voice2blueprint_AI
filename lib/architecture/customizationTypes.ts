export type ExteriorPaletteId =
  | "modern_white_grey"
  | "luxury_cream_gold"
  | "charcoal_wood"
  | "white_natural_stone"
  | "mediterranean"
  | "contemporary_black_white";

export interface ExteriorCustomization {
  paletteId: ExteriorPaletteId;
  mainWallColor: string;
  secondaryWallColor: string;
  boundaryWallColor: string;
  roofColor: string;
  windowFrameColor: string;
  doorColor: string;
  balconyRailingColor: string;
  trimAccentColor: string;
}

export type InteriorThemeId =
  | "luxury_modern"
  | "minimalist"
  | "premium_contemporary"
  | "warm_wooden"
  | "royal_classic"
  | "scandinavian";

export interface InteriorCustomization {
  themeId: InteriorThemeId;
  wallColor: string;
  flooringColor: string;
  ceilingColor: string;
  doorColor: string;
  windowFrameColor: string;
  kitchenCabinetColor: string;
  bathroomTileColor: string;
  furnitureColor: string;
  scope: "current_floor" | "all_floors";
}

export type FurnitureStyleId = "modern" | "luxury" | "minimalist" | "wooden" | "contemporary";

export interface FurnitureCustomization {
  style: FurnitureStyleId;
  material: string;
  primaryColor: string;
  accentColor: string;
  woodTone: string;
  scope: "current_floor" | "all_floors";
}

export interface ProjectCustomizationState {
  selectedFloor: number | null;
  exterior: ExteriorCustomization;
  interior: InteriorCustomization;
  furniture: FurnitureCustomization;
}

export const PREDEFINED_EXTERIOR_PALETTES: Record<
  ExteriorPaletteId,
  { label: string; description: string; colors: Omit<ExteriorCustomization, "paletteId"> }
> = {
  modern_white_grey: {
    label: "Modern White & Grey",
    description: "Sleek crisp white facade with graphite accents and dark anodized frames",
    colors: {
      mainWallColor: "#f8fafc",
      secondaryWallColor: "#475569",
      boundaryWallColor: "#334155",
      roofColor: "#e2e8f0",
      windowFrameColor: "#0f172a",
      doorColor: "#78350f",
      balconyRailingColor: "#38bdf8",
      trimAccentColor: "#1e293b",
    },
  },
  luxury_cream_gold: {
    label: "Luxury Cream & Gold",
    description: "Roman travertine cream stucco with brushed gold accents and bronze trims",
    colors: {
      mainWallColor: "#fdfbf7",
      secondaryWallColor: "#d4af37",
      boundaryWallColor: "#e5d5b7",
      roofColor: "#fef3c7",
      windowFrameColor: "#b45309",
      doorColor: "#92400e",
      balconyRailingColor: "#f59e0b",
      trimAccentColor: "#b45309",
    },
  },
  charcoal_wood: {
    label: "Charcoal & Wood",
    description: "Dark monolithic basalt slate contrasted with warm natural teak louvers",
    colors: {
      mainWallColor: "#1e293b",
      secondaryWallColor: "#854d0e",
      boundaryWallColor: "#0f172a",
      roofColor: "#334155",
      windowFrameColor: "#020617",
      doorColor: "#78350f",
      balconyRailingColor: "#0284c7",
      trimAccentColor: "#78350f",
    },
  },
  white_natural_stone: {
    label: "White & Natural Stone",
    description: "Pure white mineral stucco accented with natural chiseled stone borders",
    colors: {
      mainWallColor: "#ffffff",
      secondaryWallColor: "#a8a29e",
      boundaryWallColor: "#78716c",
      roofColor: "#f5f5f4",
      windowFrameColor: "#292524",
      doorColor: "#57534e",
      balconyRailingColor: "#94a3b8",
      trimAccentColor: "#44403c",
    },
  },
  mediterranean: {
    label: "Mediterranean",
    description: "Sun-baked terracotta clay with Santorini azure accents and sandstone walls",
    colors: {
      mainWallColor: "#fef3c7",
      secondaryWallColor: "#ea580c",
      boundaryWallColor: "#fed7aa",
      roofColor: "#c2410c",
      windowFrameColor: "#0284c7",
      doorColor: "#0369a1",
      balconyRailingColor: "#38bdf8",
      trimAccentColor: "#c2410c",
    },
  },
  contemporary_black_white: {
    label: "Contemporary Black & White",
    description: "High-contrast obsidian black monolithic massing framed in gloss white banding",
    colors: {
      mainWallColor: "#0f172a",
      secondaryWallColor: "#ffffff",
      boundaryWallColor: "#020617",
      roofColor: "#1e293b",
      windowFrameColor: "#ffffff",
      doorColor: "#ffffff",
      balconyRailingColor: "#38bdf8",
      trimAccentColor: "#ffffff",
    },
  },
};

export const PREDEFINED_INTERIOR_THEMES: Record<
  InteriorThemeId,
  { label: string; description: string; colors: Omit<InteriorCustomization, "themeId" | "scope"> }
> = {
  luxury_modern: {
    label: "Luxury Modern",
    description: "Pure statuario marble flooring, satin white walls, and matte black cabinetry",
    colors: {
      wallColor: "#f8fafc",
      flooringColor: "#ffffff",
      ceilingColor: "#ffffff",
      doorColor: "#1e293b",
      windowFrameColor: "#0f172a",
      kitchenCabinetColor: "#0f172a",
      bathroomTileColor: "#e2e8f0",
      furnitureColor: "#334155",
    },
  },
  minimalist: {
    label: "Minimalist",
    description: "Zen white walls, light micro-cement floors, and flush handleless cabinetry",
    colors: {
      wallColor: "#ffffff",
      flooringColor: "#f3f4f6",
      ceilingColor: "#ffffff",
      doorColor: "#e5e7eb",
      windowFrameColor: "#ffffff",
      kitchenCabinetColor: "#f9fafb",
      bathroomTileColor: "#f1f5f9",
      furnitureColor: "#64748b",
    },
  },
  premium_contemporary: {
    label: "Premium Contemporary",
    description: "Cool grey pearl walls, glazed vitrified tiles, and cobalt acrylic kitchen",
    colors: {
      wallColor: "#f1f5f9",
      flooringColor: "#e2e8f0",
      ceilingColor: "#f8fafc",
      doorColor: "#78350f",
      windowFrameColor: "#1e293b",
      kitchenCabinetColor: "#0284c7",
      bathroomTileColor: "#06b6d4",
      furnitureColor: "#0284c7",
    },
  },
  warm_wooden: {
    label: "Warm Wooden",
    description: "Herringbone teak wood flooring, warm ivory walls, and walnut cabinetry",
    colors: {
      wallColor: "#fefce8",
      flooringColor: "#854d0e",
      ceilingColor: "#fef3c7",
      doorColor: "#78350f",
      windowFrameColor: "#78350f",
      kitchenCabinetColor: "#92400e",
      bathroomTileColor: "#d97706",
      furnitureColor: "#78350f",
    },
  },
  royal_classic: {
    label: "Royal Classic",
    description: "Nero marquina black marble with gold veining, mahogany doors, and crimson velvet",
    colors: {
      wallColor: "#fdfbf7",
      flooringColor: "#1e293b",
      ceilingColor: "#fef3c7",
      doorColor: "#581c87",
      windowFrameColor: "#d4af37",
      kitchenCabinetColor: "#581c87",
      bathroomTileColor: "#831843",
      furnitureColor: "#831843",
    },
  },
  scandinavian: {
    label: "Scandinavian",
    description: "Nordic light ash flooring, mist grey walls, and sage pastel mint accents",
    colors: {
      wallColor: "#f8fafc",
      flooringColor: "#fed7aa",
      ceilingColor: "#ffffff",
      doorColor: "#fde047",
      windowFrameColor: "#475569",
      kitchenCabinetColor: "#14b8a6",
      bathroomTileColor: "#e0f2fe",
      furnitureColor: "#14b8a6",
    },
  },
};

export const PREDEFINED_FURNITURE_STYLES: Record<
  FurnitureStyleId,
  { label: string; description: string; previewIcon: string; defaults: Omit<FurnitureCustomization, "style" | "scope"> }
> = {
  modern: {
    label: "Modern",
    description: "Low-profile sectional sofas, platform beds, marble dining, and minimalist floating vanities",
    previewIcon: "Tv",
    defaults: {
      material: "Velvet & Steel",
      primaryColor: "#334155",
      accentColor: "#0284c7",
      woodTone: "#78350f",
    },
  },
  luxury: {
    label: "Luxury",
    description: "Chesterfield tufted sofas, grand king headboards, gold-leaf brass dining, and jacuzzi tubs",
    previewIcon: "Sparkles",
    defaults: {
      material: "Italian Velvet & Brass",
      primaryColor: "#831843",
      accentColor: "#d4af37",
      woodTone: "#451a03",
    },
  },
  minimalist: {
    label: "Minimalist",
    description: "Japanese tatami platform beds, flush unbleached linen block sofas, and trestle dining tables",
    previewIcon: "Box",
    defaults: {
      material: "Linen & Light Oak",
      primaryColor: "#64748b",
      accentColor: "#94a3b8",
      woodTone: "#d97706",
    },
  },
  wooden: {
    label: "Wooden",
    description: "Solid teak wood frames, tan leather cushions, 4-poster beds, and live-edge walnut tables",
    previewIcon: "Coffee",
    defaults: {
      material: "Solid Teak & Leather",
      primaryColor: "#78350f",
      accentColor: "#92400e",
      woodTone: "#854d0e",
    },
  },
  contemporary: {
    label: "Contemporary",
    description: "Curved organic bouclé sectionals, fluted ribbed nightstands, and pill-shaped ceramic tables",
    previewIcon: "Palette",
    defaults: {
      material: "Bouclé & Fluted Wood",
      primaryColor: "#0284c7",
      accentColor: "#14b8a6",
      woodTone: "#78350f",
    },
  },
};

export function getDefaultCustomizationState(): ProjectCustomizationState {
  return {
    selectedFloor: null,
    exterior: {
      paletteId: "modern_white_grey",
      ...PREDEFINED_EXTERIOR_PALETTES.modern_white_grey.colors,
    },
    interior: {
      themeId: "luxury_modern",
      ...PREDEFINED_INTERIOR_THEMES.luxury_modern.colors,
      scope: "all_floors",
    },
    furniture: {
      style: "modern",
      ...PREDEFINED_FURNITURE_STYLES.modern.defaults,
      scope: "all_floors",
    },
  };
}

