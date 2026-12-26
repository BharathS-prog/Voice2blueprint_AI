export interface ProjectSummary {
  title: string;
  tagline: string;
  executiveSummary: string;
  problemStatement: string;
  proposedSolution: string;
  targetUsers: string[];
  coreObjectives: string[];
  scope: {
    inScope: string[];
    outOfScope: string[];
  };
  assumptions: string[];
  limitations: string[];
}

export interface FunctionalRequirement {
  id: string; // e.g. "FR-001"
  title: string;
  description: string;
  priority: "High" | "Medium" | "Low";
  category: string;
}

export interface NonFunctionalRequirement {
  id: string; // e.g. "NFR-001"
  category: "Performance" | "Security" | "Scalability" | "Reliability" | "Usability";
  description: string;
  metric: string;
}

export interface UserRole {
  role: string;
  description: string;
  permissions: string[];
}

export interface UserStory {
  id: string;
  asA: string;
  iWantTo: string;
  soThat: string;
  acceptanceCriteria: string[];
}

export interface RequirementsData {
  functional: FunctionalRequirement[];
  nonFunctional: NonFunctionalRequirement[];
  userRoles: UserRole[];
  userStories: UserStory[];
}

export interface TechItem {
  name: string;
  category: string;
  purpose: string;
  rationale: string;
  alternatives: string[];
}

export interface TechStackData {
  frontend: TechItem[];
  backend: TechItem[];
  database: TechItem[];
  devops: TechItem[];
  aiMl?: TechItem[];
  architectureStyle: string; // e.g., "Event-Driven Microservices" or "Modern Modular Monolith"
}

export interface ArchitectureComponent {
  id: string;
  name: string;
  type: "Client" | "Gateway" | "Service" | "Database" | "Cache" | "Queue" | "External" | "AI Engine";
  description: string;
  technologies: string[];
  connectsTo: string[];
}

export interface SystemArchitectureData {
  overview: string;
  diagramMermaid: string;
  components: ArchitectureComponent[];
  communicationProtocols: string[];
  deploymentStrategy: string;
  securityMeasures: string[];
}

export interface DatabaseField {
  name: string;
  type: string;
  isPrimary?: boolean;
  isForeign?: boolean;
  isNullable?: boolean;
  description?: string;
}

export interface DatabaseEntity {
  name: string;
  description: string;
  fields: DatabaseField[];
  relations: string[];
}

export interface DatabaseDesignData {
  databaseType: "Relational (PostgreSQL/MySQL)" | "Document (MongoDB)" | "Graph" | "Hybrid" | "Timeseries";
  entities: DatabaseEntity[];
  diagramMermaid: string;
  sqlSchema: string;
  indexRecommendations: string[];
}

export interface ApiEndpoint {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  path: string;
  summary: string;
  authRequired: boolean;
  requestBodySchema?: string;
  responseBodySchema: string;
  errorCodes: { code: number; description: string }[];
}

export interface ApiSpecsData {
  baseUrl: string;
  authType: "JWT Bearer" | "OAuth2" | "API Key" | "Session";
  endpoints: ApiEndpoint[];
}

export interface WorkflowItem {
  id: string;
  title: string;
  description: string;
  steps: string[];
}

export interface WorkflowsData {
  diagramMermaid: string;
  workflows: WorkflowItem[];
  errorRecoveryPaths: string[];
}

export interface AiMlPipelineData {
  problemFormulation: string;
  dataRequirements: string[];
  dataPreprocessing: string[];
  featureEngineering: string[];
  recommendedModels: {
    modelName: string;
    type: string;
    pros: string;
    cons: string;
  }[];
  trainingStrategy: string;
  evaluationMetrics: string[];
  deploymentAndServing: string;
  monitoringAndDrift: string;
  ethicalConsiderations: string[];
}

export interface FeasibilityData {
  overallScore: number; // 0-100
  technicalFeasibility: { score: number; rationale: string };
  financialFeasibility: { score: number; rationale: string };
  operationalFeasibility: { score: number; rationale: string };
  majorRisks: {
    risk: string;
    severity: "High" | "Medium" | "Low";
    mitigation: string;
  }[];
}

export interface CostEstimationData {
  estimatedDevWeeks: number;
  teamRequirements: { role: string; count: number; responsibilities: string }[];
  infrastructureCostMonthly: {
    service: string;
    estimatedCostUsd: string;
    tier: string;
  }[];
  totalEstimatedMonthlyCloud: string;
}

export interface RoadmapPhase {
  phase: number;
  name: string;
  durationWeeks: number;
  milestones: string[];
  tasks: string[];
  deliverables: string[];
}

export interface RoadmapData {
  totalWeeks: number;
  phases: RoadmapPhase[];
}

export interface ScaffoldFile {
  path: string;
  purpose: string;
  content: string;
}

export interface CodeScaffoldData {
  fileTree: string;
  starterFiles: ScaffoldFile[];
  setupCommands: string[];
}

export interface ArchitectureComparison {
  name: "Budget-Friendly" | "Balanced" | "Scalable / Enterprise";
  tagline: string;
  pros: string[];
  cons: string[];
  estimatedCost: string;
  complexity: string;
  stackSummary: string;
}

export interface GapDetectionItem {
  category: "Security" | "Requirement" | "Architecture" | "Data" | "Deployment";
  issue: string;
  severity: "High" | "Medium" | "Low";
  recommendation: string;
}

// ==========================================
// DYNAMIC VISUAL PLANNING & DELIVERABLES TYPES
// ==========================================

export type VisualProjectCategory =
  | "civil_construction"
  | "iot_hardware"
  | "software_mobile"
  | "industrial_mechanical"
  | "business_service"
  | "data_ai_scientific"
  | "custom_other";

export interface VisualDeliverablePlanItem {
  id: string;
  type:
    | "3d_model"
    | "floor_plan"
    | "elevation"
    | "ui_mockup"
    | "diagram"
    | "video_walkthrough"
    | "materials_cost"
    | "process_layout"
    | "storefront_journey"
    | "hardware_wiring";
  title: string;
  purpose: string;
  status: "ready" | "generating" | "optional";
  format: string;
  dependencies: string[];
}

export interface VisualPlan {
  projectCategory: VisualProjectCategory;
  categoryLabel: string;
  subCategory: string;
  physicalOrDigital: "physical" | "digital" | "hybrid";
  primaryVisualType: string;
  deliverables: VisualDeliverablePlanItem[];
  missingInformation: string[];
  assumptions: string[];
}

// 1. Civil Construction Parametric Model Spec
export interface WindowSpec {
  wall: "front" | "back" | "left" | "right";
  width: number;
  height: number;
  sillHeight?: number;
}

export interface DoorSpec {
  wall: "front" | "back" | "left" | "right";
  width: number;
  height?: number;
  leadsTo: string;
}

export interface RoomSpec {
  id: string;
  name: string;
  type:
    | "living"
    | "bedroom"
    | "kitchen"
    | "bathroom"
    | "parking"
    | "balcony"
    | "terrace"
    | "corridor"
    | "staircase"
    | "office"
    | "dining"
    | "pool";
  x: number; // in feet from plot left
  z: number; // in feet from plot front
  width: number; // in feet
  depth: number; // in feet
  height: number; // in feet
  color: string;
  flooring: string;
  features: string[];
  windows: WindowSpec[];
  doors: DoorSpec[];
}

export interface FloorSpec {
  floorNumber: number; // 0 = Ground Floor, 1 = First Floor, etc.
  name: string;
  elevationYFt: number;
  rooms: RoomSpec[];
}

export interface StaircaseSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  type: string;
}

export interface MaterialFinishesSpec {
  exteriorWalls: string;
  roofing: string;
  framing: string;
  glazing: string;
  paintFinish: string;
  flooringPrimary: string;
}

export interface CivilQuantityItem {
  material: string;
  quantity: string;
  unit: string;
  approxCostRange: string;
  coverage: string;
}

export interface KeyframeCameraPoint {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  label: string;
  durationSec: number;
}

export interface CivilBuildingModelSpec {
  type: "civil";
  plotWidthFt: number;
  plotLengthFt: number;
  totalPlotAreaSqFt: number;
  builtUpAreaSqFt: number;
  floorsCount: number;
  bedroomsCount: number;
  bathroomsCount: number;
  hasParking: boolean;
  hasTerrace: boolean;
  hasBalcony: boolean;
  hasPool?: boolean;
  poolSpec?: {
    x: number;
    z: number;
    width: number;
    depth: number;
    depthFt: number;
  };
  gardenSpec?: {
    width: number;
    depth: number;
  };
  facadeStyle?: "mafia_luxury" | "minimalist_glass" | "contemporary_villa" | string;
  landscapingStyle?: "resort_palms" | "minimalist_zen" | "standard_lawn" | string;
  compoundWall?: {
    heightFt: number;
    style: "stone_fortress" | "minimalist_hedges" | "modern_slate" | "open_boundary" | string;
    gateStyle: "grand_bronze" | "minimalist_black" | "sliding_steel" | string;
  };
  architecturalStyle: string;
  wallThicknessFt: number;
  floorHeightFt: number;
  orientation: string;
  floors: FloorSpec[];
  staircase: StaircaseSpec;
  materials: MaterialFinishesSpec;
  civilQuantityEstimates: CivilQuantityItem[];
  cameraWalkthroughPath: KeyframeCameraPoint[];
  regulatoryDisclaimer: string;
  customizations?: any;
  glbModelUrl?: string;
}

// 2. Software & Mobile Prototype Spec
export interface ScreenComponentSpec {
  type: "header" | "button" | "input" | "card" | "list" | "chart" | "nav" | "avatar";
  label: string;
  icon?: string;
  action?: string;
}

export interface ScreenSpec {
  id: string;
  name: string;
  title: string;
  purpose: string;
  route: string;
  components: ScreenComponentSpec[];
  themeColor: string;
}

export interface VisualStyleConfig {
  backgroundColor?: string;
  surfaceColor?: string;
  accentColor?: string;
  textColor?: string;
  themePreset?: "default" | "professional" | "minimalist" | "modern" | "dark_blue" | "light";
  layoutDensity?: "compact" | "comfortable" | "spacious";
  showMetrics?: boolean;
}

export interface ProjectModificationOperation {
  op:
    | "UPDATE_TITLE"
    | "UPDATE_SUMMARY"
    | "UPDATE_REQUIREMENTS"
    | "UPDATE_TECH_STACK"
    | "UPDATE_VISUAL_STYLE"
    | "UPDATE_BRANCH_MODEL"
    | "REGENERATE_FROM_REQUIREMENTS";
  target?: string;
  payload: Record<string, any>;
}

export interface ModificationHistoryEntry {
  version: number;
  timestamp: string;
  instruction: string;
  branch: string;
  operations: ProjectModificationOperation[];
  appliedChanges: string[];
  failedOperations: string[];
  validationPassed: boolean;
  regenerationStatus: "none" | "partial" | "full";
}

export interface SoftwarePrototypeModelSpec {
  type: "software";
  platform: "Mobile (iOS/Android)" | "Web Application" | "Desktop App";
  screens: ScreenSpec[];
  userFlow: { from: string; to: string; trigger: string }[];
  primaryBrandColor: string;
  visualConfig?: VisualStyleConfig;
}

// 3. IoT & Embedded Prototype Spec
export interface HardwareComponentSpec {
  id: string;
  name: string;
  type: "Microcontroller" | "Sensor" | "Actuator" | "Power" | "Radio" | "Display";
  xMm: number;
  yMm: number;
  zMm: number;
  color: string;
  description: string;
  pinConnections: string[];
}

export interface IoTPrototypeModelSpec {
  type: "iot";
  enclosure: {
    widthMm: number;
    depthMm: number;
    heightMm: number;
    material: string;
    ipRating: string;
  };
  components: HardwareComponentSpec[];
  wiringDiagram: { fromComponent: string; fromPin: string; toComponent: string; toPin: string; wireColor: string }[];
  telemetryStreamDemo: { sensor: string; unit: string; simulatedValues: number[] }[];
  visualConfig?: VisualStyleConfig;
}

// 4. Industrial Facility Prototype Spec
export interface FacilityZoneSpec {
  id: string;
  name: string;
  type: "Production" | "Storage" | "Dispatch" | "Inspection" | "Offices";
  xM: number;
  zM: number;
  widthM: number;
  depthM: number;
  color: string;
  equipment: string[];
}

export interface IndustrialLayoutModelSpec {
  type: "industrial";
  facilityDimensions: { widthM: number; depthM: number; heightM: number };
  zones: FacilityZoneSpec[];
  logisticsWorkflow: string[];
  visualConfig?: VisualStyleConfig;
}

// 5. Business Concept Spec
export interface BusinessConceptModelSpec {
  type: "business";
  customerTouchpoints: { stage: string; channel: string; action: string; conversionGoal: string }[];
  storefrontConcept: {
    brandName: string;
    tagline: string;
    heroPitch: string;
    productTiers: { name: string; price: string; features: string[] }[];
  };
  visualConfig?: VisualStyleConfig;
}

// Universal Model Spec Union
export type UniversalModelSpec =
  | CivilBuildingModelSpec
  | SoftwarePrototypeModelSpec
  | IoTPrototypeModelSpec
  | IndustrialLayoutModelSpec
  | BusinessConceptModelSpec;

export interface VisualDeliverablesBundle {
  visualPlan: VisualPlan;
  modelSpecification: UniversalModelSpec;
  renderedViews?: {
    perspectiveRenderSvg?: string;
    frontElevationSvg?: string;
    floorPlanGfSvg?: string;
    floorPlanFfSvg?: string;
  };
}

export interface CompleteBlueprint {
  projectId: string;
  version: number;
  summary: ProjectSummary;
  requirements: RequirementsData;
  techStack: TechStackData;
  architecture: SystemArchitectureData;
  databaseDesign: DatabaseDesignData;
  apiSpecs: ApiSpecsData;
  workflows: WorkflowsData;
  aiMlPipeline?: AiMlPipelineData;
  feasibility: FeasibilityData;
  costEstimation: CostEstimationData;
  roadmap: RoadmapData;
  codeScaffold: CodeScaffoldData;
  gapsAndRisks: GapDetectionItem[];
  alternativeArchitectures: ArchitectureComparison[];
  visualPlan?: VisualPlan;
  modelSpecification?: UniversalModelSpec;
  visualDeliverables?: VisualDeliverablesBundle;
  modificationHistory?: ModificationHistoryEntry[];
  createdAt: string;
}
