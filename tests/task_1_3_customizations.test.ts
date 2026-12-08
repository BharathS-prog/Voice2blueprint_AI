import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  PREDEFINED_EXTERIOR_PALETTES,
  PREDEFINED_INTERIOR_THEMES,
  PREDEFINED_FURNITURE_STYLES,
  getDefaultCustomizationState,
  ExteriorPaletteId,
  InteriorThemeId,
  FurnitureStyleId,
} from "../lib/architecture/customizationTypes";
import { buildRoomFurniture } from "../lib/architecture/proceduralFurniture";

describe("Task 1.3 - Architectural Floor Selector, Customizations & Furniture Tests", () => {
  test("Default customization state is complete and valid", () => {
    const defaults = getDefaultCustomizationState();
    assert.equal(defaults.selectedFloor, null, "Default selectedFloor should be null (All Floors)");

    // Exterior defaults
    assert.equal(defaults.exterior.paletteId, "modern_white_grey");
    assert.ok(defaults.exterior.mainWallColor);
    assert.ok(defaults.exterior.secondaryWallColor);
    assert.ok(defaults.exterior.boundaryWallColor);
    assert.ok(defaults.exterior.roofColor);
    assert.ok(defaults.exterior.windowFrameColor);
    assert.ok(defaults.exterior.doorColor);
    assert.ok(defaults.exterior.balconyRailingColor);
    assert.ok(defaults.exterior.trimAccentColor);

    // Interior defaults
    assert.equal(defaults.interior.themeId, "luxury_modern");
    assert.equal(defaults.interior.scope, "all_floors");
    assert.ok(defaults.interior.wallColor);
    assert.ok(defaults.interior.flooringColor);
    assert.ok(defaults.interior.ceilingColor);

    // Furniture defaults
    assert.equal(defaults.furniture.style, "modern");
    assert.equal(defaults.furniture.scope, "all_floors");
    assert.ok(defaults.furniture.primaryColor);
    assert.ok(defaults.furniture.accentColor);
    assert.ok(defaults.furniture.woodTone);
  });

  test("All 6 Predefined Exterior Palettes are properly configured", () => {
    const expectedPalettes: ExteriorPaletteId[] = [
      "modern_white_grey",
      "luxury_cream_gold",
      "charcoal_wood",
      "white_natural_stone",
      "mediterranean",
      "contemporary_black_white",
    ];

    assert.equal(Object.keys(PREDEFINED_EXTERIOR_PALETTES).length, 6);

    for (const id of expectedPalettes) {
      const palette = PREDEFINED_EXTERIOR_PALETTES[id];
      assert.ok(palette, `Palette ${id} must exist`);
      assert.ok(palette.label, `Palette ${id} must have a label`);
      assert.ok(palette.description, `Palette ${id} must have a description`);
      assert.ok(palette.colors.mainWallColor.startsWith("#"), `${id} mainWallColor must be hex`);
      assert.ok(palette.colors.roofColor.startsWith("#"), `${id} roofColor must be hex`);
      assert.ok(palette.colors.doorColor.startsWith("#"), `${id} doorColor must be hex`);
      assert.ok(palette.colors.boundaryWallColor.startsWith("#"), `${id} boundaryWallColor must be hex`);
      assert.ok(palette.colors.windowFrameColor.startsWith("#"), `${id} windowFrameColor must be hex`);
      assert.ok(palette.colors.balconyRailingColor.startsWith("#"), `${id} balconyRailingColor must be hex`);
      assert.ok(palette.colors.trimAccentColor.startsWith("#"), `${id} trimAccentColor must be hex`);
    }
  });

  test("All 6 Predefined Interior Themes are properly configured", () => {
    const expectedThemes: InteriorThemeId[] = [
      "luxury_modern",
      "minimalist",
      "premium_contemporary",
      "warm_wooden",
      "royal_classic",
      "scandinavian",
    ];

    assert.equal(Object.keys(PREDEFINED_INTERIOR_THEMES).length, 6);

    for (const id of expectedThemes) {
      const theme = PREDEFINED_INTERIOR_THEMES[id];
      assert.ok(theme, `Theme ${id} must exist`);
      assert.ok(theme.label, `Theme ${id} must have a label`);
      assert.ok(theme.colors.wallColor.startsWith("#"), `${id} wallColor must be hex`);
      assert.ok(theme.colors.flooringColor.startsWith("#"), `${id} flooringColor must be hex`);
      assert.ok(theme.colors.ceilingColor.startsWith("#"), `${id} ceilingColor must be hex`);
      assert.ok(theme.colors.doorColor.startsWith("#"), `${id} doorColor must be hex`);
      assert.ok(theme.colors.windowFrameColor.startsWith("#"), `${id} windowFrameColor must be hex`);
      assert.ok(theme.colors.kitchenCabinetColor.startsWith("#"), `${id} kitchenCabinetColor must be hex`);
      assert.ok(theme.colors.bathroomTileColor.startsWith("#"), `${id} bathroomTileColor must be hex`);
      assert.ok(theme.colors.furnitureColor.startsWith("#"), `${id} furnitureColor must be hex`);
    }
  });

  test("All 5 Predefined Furniture Styles are properly configured", () => {
    const expectedStyles: FurnitureStyleId[] = ["modern", "luxury", "minimalist", "wooden", "contemporary"];

    assert.equal(Object.keys(PREDEFINED_FURNITURE_STYLES).length, 5);

    for (const id of expectedStyles) {
      const fStyle = PREDEFINED_FURNITURE_STYLES[id];
      assert.ok(fStyle, `Furniture style ${id} must exist`);
      assert.ok(fStyle.label, `Furniture style ${id} must have a label`);
      assert.ok(fStyle.defaults.primaryColor.startsWith("#"), `${id} primaryColor must be hex`);
      assert.ok(fStyle.defaults.accentColor.startsWith("#"), `${id} accentColor must be hex`);
      assert.ok(fStyle.defaults.woodTone.startsWith("#"), `${id} woodTone must be hex`);
    }
  });

  test("Procedural Furniture Generator builds valid 3D groups for all room types", () => {
    const roomTypes = ["living", "bedroom", "kitchen", "bathroom"];
    const styles: FurnitureStyleId[] = ["modern", "luxury", "minimalist", "wooden", "contemporary"];

    for (const rType of roomTypes) {
      for (const st of styles) {
        const group = buildRoomFurniture({
          style: st,
          primaryColor: "#334155",
          accentColor: "#38bdf8",
          woodTone: "#78350f",
          roomType: rType,
          roomX: 5,
          roomZ: 8,
          roomWidth: 14,
          roomDepth: 16,
          floorBaseY: 0.8,
          isMaster: true,
        });

        assert.ok(group, `Furniture group for ${rType} (${st}) must be generated`);
        assert.ok(group.children.length > 0, `Furniture group for ${rType} (${st}) must have 3D components`);
      }
    }
  });
});

