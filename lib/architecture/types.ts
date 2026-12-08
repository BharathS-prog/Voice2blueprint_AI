import { RoomSpec, CivilBuildingModelSpec, CivilQuantityItem } from "../types/blueprint";

export type ArchitecturalPartId =
  | "part_1_overview"
  | "part_2_floor_plans_2d"
  | "part_3_floor_plan_3d"
  | "part_4_exterior_3d"
  | "part_5_interior_3d"
  | "part_6_walkthrough"
  | "part_7_structural"
  | "part_8_materials"
  | "part_9_quantity_takeoff"
  | "part_10_cost_estimation";

export interface ArchitecturalPartMeta {
  id: ArchitecturalPartId;
  partNumber: number;
  title: string;
  shortTitle: string;
  tagline: string;
  iconName: string;
  description: string;
  status: "ready" | "generating" | "error";
  lastGeneratedAt: string;
}

export type TamilNaduCity =
  | "chennai"
  | "coimbatore"
  | "madurai"
  | "tiruchirappalli"
  | "salem"
  | "tirunelveli"
  | "vellore"
  | "erode";

export interface MaterialPriceItem {
  id: string;
  category: "cement" | "steel" | "sand_aggregate" | "masonry" | "flooring" | "paint" | "wood_joinery" | "labour";
  name: string;
  brandOrGrade: string;
  unit: string;
  baseRateINR: number;
  cityRatesINR: Record<TamilNaduCity, number>;
  sourceName: string;
  sourceUrl: string;
  lastUpdated: string;
  isUserOverridden?: boolean;
}

export interface DetailedBoQItem {
  itemNo: number;
  category: string;
  materialOrWork: string;
  specification: string;
  calculatedQuantity: number;
  unit: string;
  unitRateINR: number;
  totalAmountINR: number;
  priceSource: string;
  lastUpdated: string;
  calculationMethod: string;
  costComponent: "material" | "labour" | "equipment" | "contingency";
}

export interface ConstructionCostSummary {
  city: TamilNaduCity;
  cityName: string;
  builtUpAreaSqFt: number;
  materialCostINR: number;
  labourCostINR: number;
  equipmentCostINR: number;
  subTotalINR: number;
  gstTaxINR: number; // 18% GST
  contingencyINR: number; // 5%
  contractorOverheadINR: number; // 10%
  grandTotalTurnkeyINR: number;
  grandTotalUSD: number;
  ratePerSqFtINR: number;
  lastPriceRefresh: string;
  priceDataSource: string;
  items: DetailedBoQItem[];
}
