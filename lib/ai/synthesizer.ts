import { CompleteBlueprint } from "../types/blueprint";
import { planVisualDeliverables } from "./visualPlanner";

/**
 * Intelligent Domain-Specific Blueprint Synthesizer.
 * Analyzes natural language idea description, extracts domain signals,
 * user roles, technical components, and constructs an authentic 12-stage blueprint
 * with complete Mermaid diagrams, SQL schemas, API specs, and functional code.
 */
export function synthesizeBlueprint(
  projectId: string,
  title: string,
  description: string,
  domain: string,
  complexity: string,
  timelineWeeks = 12
): CompleteBlueprint {
  const descLower = description.toLowerCase();

  // Detect domain traits and keywords
  const isCivil =
    domain.toLowerCase().includes("construction") ||
    domain.toLowerCase().includes("architect") ||
    domain.toLowerCase().includes("civil") ||
    descLower.includes("house") ||
    descLower.includes("home") ||
    descLower.includes("villa") ||
    descLower.includes("apartment") ||
    descLower.includes("building") ||
    descLower.includes("floor plan") ||
    descLower.includes("elevation") ||
    descLower.includes("bedroom") ||
    descLower.includes("bhk") ||
    descLower.includes("g+1") ||
    descLower.includes("g+2") ||
    descLower.includes("g+3") ||
    descLower.includes("g + 2") ||
    descLower.includes("g + 1") ||
    descLower.includes("duplex") ||
    descLower.includes("triplex") ||
    descLower.includes("residential") ||
    descLower.includes("sq ft") ||
    descLower.includes("sqft");

  const isIoT =
    !isCivil &&
    (domain.includes("IoT") ||
      descLower.includes("sensor") ||
      descLower.includes("hardware") ||
      descLower.includes("esp32") ||
      descLower.includes("raspberry") ||
      descLower.includes("soil") ||
      descLower.includes("moisture") ||
      descLower.includes("irrigation"));

  const isAI =
    !isCivil &&
    (domain.includes("AI") ||
      descLower.includes("model") ||
      descLower.includes("machine learning") ||
      descLower.includes("neural") ||
      descLower.includes("predict") ||
      descLower.includes("cv") ||
      descLower.includes("vision") ||
      descLower.includes("nlp"));

  const isHealthcare =
    !isCivil &&
    (domain.includes("Health") ||
      descLower.includes("patient") ||
      descLower.includes("doctor") ||
      descLower.includes("clinic") ||
      descLower.includes("medical") ||
      descLower.includes("hospital"));

  const isAgri =
    !isCivil &&
    (domain.includes("Agri") ||
      descLower.includes("farm") ||
      descLower.includes("crop") ||
      descLower.includes("irrigation") ||
      descLower.includes("fertilizer"));

  const isFinTech =
    !isCivil &&
    (domain.includes("FinTech") ||
      descLower.includes("payment") ||
      descLower.includes("crypto") ||
      descLower.includes("wallet") ||
      descLower.includes("transaction"));

  // Determine Primary Technologies
  let feTech = "Next.js 15 (React 19, TypeScript, Tailwind CSS)";
  let beTech = "Node.js with TypeScript & Fastify / Next.js API Routes";
  let dbTech = "PostgreSQL 16 with Prisma ORM & pgvector";
  let devopsTech = "Docker, GitHub Actions, AWS ECS / Vercel";
  let archStyle = "Modern Modular Monolith with Event Bus";

  if (isCivil) {
    feTech = "3D WebGL / Three.js Architectural Engine, BIM Coordination & SVG CAD Plans";
    beTech = "Spatial Geometry Calculation & Parametric Architectural Engine";
    dbTech = "Architectural Opening Schedule & Civil Bill of Quantities (BoQ) Database";
    devopsTech = "IFC / CAD / WebGL Asset Pipeline & Cloud 3D Streaming";
    archStyle = "RCC Framed Spatial Structure with Cross-Ventilation & Solar Optimization";
  } else if (isIoT) {
    beTech = "Node.js Event Broker (MQTT / Mosquitto) + Go microservices";
    dbTech = "TimescaleDB (PostgreSQL) for time-series sensor telemetry + Redis cache";
    archStyle = "Edge-to-Cloud Hybrid with MQTT Message Bus";
  } else if (isAI) {
    beTech = "FastAPI (Python 3.11) with PyTorch / HuggingFace & Node.js Gateway";
    dbTech = "PostgreSQL with pgvector for embeddings & Redis for caching";
    archStyle = "Asynchronous Microservices with Celery / Redis Task Queue";
  } else if (isHealthcare) {
    dbTech = "PostgreSQL with HIPAA-compliant row-level encryption & audit logs";
    archStyle = "Zero-Trust Secure Microservices with mTLS";
  }

  // Generate Stage 1: Summary
  const summary = isCivil
    ? {
        title: title || "Luxury G+2 Residential House",
        tagline: "Contemporary Architectural Blueprint & Spatial Engineering",
        executiveSummary: `Voice2Blueprint AI has synthesized a complete architectural and structural blueprint for "${title}". The design features a contemporary G+2 residential villa optimized for maximum natural daylight, cross-ventilation, earthquake-resistant RCC framed structural grid, and luxury interior space programming across Ground, First, Second, and Rooftop Terrace floors.`,
        problemStatement: `Urban residential construction on compact plots requires rigorous optimization of Floor Area Ratio (FAR), setbacks, natural illumination, and vertical circulation. The design addresses: "${description.slice(0, 150)}..."`,
        proposedSolution: `Voice2Blueprint AI designs a unified 3D architectural plan combining coordinated floor plans, cantilevered balconies, modular open living spaces, energy-efficient glazing, and detailed civil bill of quantities (BoQ).`,
        targetUsers: [
          "Homeowner & Family",
          "Principal Architect & Civil Engineers",
          "Structural & MEP Contractors",
          "Interior Designer & Landscape Consultant",
        ],
        coreObjectives: [
          `Execute structural zoning and room layout for: ${title}`,
          `Maximize natural illumination with daylight factor > 2.5% across living and sleeping zones`,
          `Ensure seismic compliance to IS 1893 / IBC standards with M25 concrete and Fe500D steel`,
          `Deliver 100% coordinated 2D floor plans, 3D interactive model, and bill of quantities`,
        ],
        scope: {
          inScope: [
            "Complete G+2 floor layouts (Ground, First, Second, and Rooftop Terrace)",
            "RCC column-and-beam frame structural specification",
            "Schedule of doors, windows, and architectural openings",
            "Bill of Quantities (BoQ) estimation for steel, cement, blocks, and finishes",
            "Interactive 3D model, interior walkthrough, and WebXR VR support",
          ],
          outOfScope: [
            "Municipal stamp approvals (requires local certified architect submission)",
            "Site-specific geo-technical borehole soil testing",
          ],
        },
        assumptions: [
          "Plot has road access conforming to municipal minimum frontage requirements.",
          "Standard soil bearing capacity of 180-220 kN/m² assumed for isolated pad footings.",
          "Municipal water and electrical grid connections available at site boundary.",
        ],
        limitations: [
          "Structural engineering parameters must be verified against local municipal bylaws.",
          "Actual excavation depths subject to on-site bedrock elevation.",
        ],
      }
    : {
        title: title || "Next-Generation Intelligent System",
        tagline: `An intelligent, scalable solution tailored for ${domain}`,
        executiveSummary: `Voice2Blueprint AI has synthesized a complete technical blueprint for "${title}". The system addresses critical inefficiencies in ${domain} by integrating ${isAI ? "machine learning inference pipelines" : "real-time reactive architectures"} with ${isIoT ? "edge telemetry and automated actuators" : "cloud-native microservices"}. Designed to deliver 99.9% uptime, end-to-end data security, and seamless developer onboarding.`,
        problemStatement: `Current solutions in ${domain} suffer from fragmented user workflows, manual bottlenecks, lack of automated real-time telemetry, and brittle legacy integrations. Users struggle with: "${description.slice(0, 150)}..."`,
        proposedSolution: `Voice2Blueprint AI designs a unified platform combining responsive client applications, a high-throughput event processing engine, automated intelligence pipelines, and real-time alerts to solve the identified bottlenecks efficiently.`,
        targetUsers: [
          "Domain Specialists & Operational Staff",
          "System Administrators & DevOps Engineers",
          "End Consumers & Field Operators",
          "Executive Stakeholders & Analysts",
        ],
        coreObjectives: [
          `Automate core operations outlined in: ${title}`,
          `Provide sub-200ms API response latency under concurrent peak load`,
          `Ensure rigorous data integrity, role-based access control, and end-to-end auditability`,
          `Enable continuous observability, automated backups, and zero-downtime rolling deploys`,
        ],
        scope: {
          inScope: [
            "Core user authentication and role management (RBAC)",
            "Real-time data ingestion, validation, and analytics dashboard",
            "Automated notifications and webhook dispatching",
            "Responsive web application and RESTful OpenAPI integration",
            ...(isIoT ? ["MQTT sensor telemetry broker and actuator triggers"] : []),
            ...(isAI ? ["Model inference endpoint and vector similarity search"] : []),
          ],
          outOfScope: [
            "Legacy on-premises mainframe migration in v1.0",
            "Native desktop client binaries (covered via responsive PWA)",
            "Third-party custom ERP integrations beyond REST webhooks",
          ],
        },
        assumptions: [
          "Target users have modern web browsers with standard broadband or 4G/5G mobile connectivity.",
          "Cloud deployment targets managed Kubernetes or containerized PaaS environments.",
          "Cloud budget complies with tier estimates documented in Stage 10.",
        ],
        limitations: [
          "Offline capabilities are restricted to cached reads until internet reconnection.",
          "Regulatory compliance (HIPAA/GDPR) requires hosting in certified regional cloud availability zones.",
        ],
      };

  // Generate Stage 2: Requirements
  const requirements = {
    functional: isCivil
      ? [
          {
            id: "AR-001",
            title: "Spatial Zoning & Vertical Circulation",
            description: "Clear architectural demarcation between public entertaining (Ground), family lounge (First), private sleeping suites (First & Second), and rooftop leisure (Terrace) connected by a central RCC cantilevered staircase.",
            priority: "High" as const,
            category: "Spatial Planning",
          },
          {
            id: "AR-002",
            title: "Seismic RCC Framed Superstructure",
            description: "Column-and-beam reinforced cement concrete frame designed to IS 456 / IS 1893 seismic standards using M25 grade concrete and Fe 500D TMT reinforcement rebars.",
            priority: "High" as const,
            category: "Structural Engineering",
          },
          {
            id: "AR-003",
            title: "Natural Daylight & Cross-Ventilation",
            description: "All habitable rooms feature external window openings with minimum 15% floor area glazing, ensuring daylight factor > 2.5% and natural stack-effect ventilation.",
            priority: "High" as const,
            category: "Environmental & Climate",
          },
          {
            id: "AR-004",
            title: "MEP, Dual-Piping & Rainwater Harvesting",
            description: "Dedicated vertical plumbing chase shafts, dual-flush greywater recycling, concealed 3-phase electrical conduits, and rooftop rainwater harvesting recharge filters.",
            priority: "Medium" as const,
            category: "Building Services (MEP)",
          },
          {
            id: "AR-005",
            title: "Rooftop Sky Lounge & Pergola",
            description: "Weatherproof accessible terrace with thermal reflective mosaic tiling, waterproof membrane, and timber pergola structure for outdoor living.",
            priority: "Medium" as const,
            category: "Landscape & Amenities",
          },
        ]
      : [
          {
            id: "FR-001",
            title: "User Authentication & Identity Federation",
            description: "Secure login, multi-factor authentication (MFA), passwordless email magic-links, and OAuth2 social providers.",
            priority: "High" as const,
            category: "Security & Auth",
          },
          {
            id: "FR-002",
            title: "Telemetry & Core Entity Ingestion",
            description: `Ingest and validate primary data objects reflecting: ${description.slice(0, 80)}`,
            priority: "High" as const,
            category: "Core Domain Logic",
          },
          {
            id: "FR-003",
            title: "Real-time Analytics & Interactive Dashboard",
            description: "Live data visualization, filtering, search, and dynamic status updates over WebSockets / Server-Sent Events.",
            priority: "High" as const,
            category: "User Experience",
          },
          {
            id: "FR-004",
            title: "Automated Alerting & Incident Notification",
            description: "Configurable alert thresholds dispatching push notifications, SMS, email, and Discord/Slack webhooks.",
            priority: "Medium" as const,
            category: "Operations",
          },
          {
            id: "FR-005",
            title: "Data Export & Audit Logs",
            description: "Export project reports in PDF, CSV, and JSON format with cryptographic audit log verification.",
            priority: "Medium" as const,
            category: "Compliance",
          },
          ...(isIoT
            ? [
                {
                  id: "FR-006",
                  title: "Edge Device Provisioning & Heartbeat Monitor",
                  description: "Automatic discovery, cryptographic handshake, and telemetry streaming from field sensors every 10 seconds.",
                  priority: "High" as const,
                  category: "Hardware / IoT",
                },
              ]
            : []),
          ...(isAI
            ? [
                {
                  id: "FR-007",
                  title: "Predictive Inference & Recommendation Engine",
                  description: "Real-time AI model inferences serving domain predictions with confidence intervals under 250ms.",
                  priority: "High" as const,
                  category: "Machine Learning",
                },
              ]
            : []),
        ],
    nonFunctional: isCivil
      ? [
          {
            id: "NFR-001",
            category: "Performance" as const,
            description: "Exterior walls constructed with Autoclaved Aerated Concrete (AAC) blocks providing overall thermal transmittance U-value < 0.6 W/m²K.",
            metric: "U-value < 0.6 W/m²K",
          },
          {
            id: "NFR-002",
            category: "Usability" as const,
            description: "Sound Transmission Class (STC) rating of 45+ dB between bedrooms and living spaces via acoustic insulation and solid partition masonry.",
            metric: "STC 45+ dB",
          },
          {
            id: "NFR-003",
            category: "Reliability" as const,
            description: "10-year defect liability warranty crystalline slurry waterproofing on all sunken toilet slabs, balconies, and open terrace.",
            metric: "10-Year Warranty",
          },
          {
            id: "NFR-004",
            category: "Reliability" as const,
            description: "Engineered minimum 75-year structural design life with 40mm nominal concrete cover for column rebars against carbonation.",
            metric: "75+ Year Design Life",
          },
        ]
      : [
          {
            id: "NFR-001",
            category: "Performance" as const,
            description: "The API gateway must respond to 95% of standard read requests in under 150ms under baseline loads.",
            metric: "p95 < 150ms",
          },
          {
            id: "NFR-002",
            category: "Reliability" as const,
            description: "System core services must maintain an SLA of 99.9% uptime excluding scheduled maintenance.",
            metric: "99.9% Uptime",
          },
          {
            id: "NFR-003",
            category: "Security" as const,
            description: "All client-to-server data in transit encrypted using TLS 1.3 and database rest encryption using AES-256.",
            metric: "AES-256 / TLS 1.3",
          },
          {
            id: "NFR-004",
            category: "Scalability" as const,
            description: "Horizontal autoscaling must increase pod instances when CPU utilization exceeds 70% for 3 continuous minutes.",
            metric: "Autoscale @ 70% CPU",
          },
        ],
    userRoles: isCivil
      ? [
          {
            role: "Homeowner / Client",
            description: "Primary occupant reviewing 3D walkthroughs, customizing finishes, and approving design revisions.",
            permissions: ["VIEW_MODEL", "CUSTOMIZE_FINISHES", "REQUEST_REVISIONS", "EXPORT_PLANS"],
          },
          {
            role: "Principal Architect & Structural Engineer",
            description: "Certified professionals responsible for structural calculations, code compliance, and sanction drawings.",
            permissions: ["EDIT_GEOMETRY", "VALIDATE_STRUCTURAL", "EXPORT_CAD", "MANAGE_SPECS"],
          },
          {
            role: "General Contractor & MEP Lead",
            description: "On-site execution team managing steel fabrication, concrete pours, masonry, and service conduits.",
            permissions: ["VIEW_BOQ", "TRACK_MILESTONES", "LOG_SITE_INSPECTIONS"],
          },
        ]
      : [
          {
            role: "Super Administrator",
            description: "Full system control, billing, API keys, audit inspection, and cluster governance.",
            permissions: ["ALL_PRIVILEGES", "MANAGE_USERS", "VIEW_AUDIT_LOGS", "SYSTEM_SETTINGS"],
          },
          {
            role: "Project Manager / Operator",
            description: "Day-to-day domain management, trigger executions, and alert configuration.",
            permissions: ["READ_REPORTS", "WRITE_ENTITIES", "TRIGGER_ACTIONS", "EXPORT_DATA"],
          },
          {
            role: "Standard Member / Viewer",
            description: "Read-only access to dashboards, visualizations, and personal account preferences.",
            permissions: ["READ_DASHBOARDS", "VIEW_DOCS"],
          },
        ],
    userStories: isCivil
      ? [
          {
            id: "US-001",
            asA: "Homeowner",
            iWantTo: "interactively walk through the 3D interior of each floor with realistic lighting and furniture",
            soThat: "I can visualize the spatial feel, room proportions, and natural lighting before construction begins",
            acceptanceCriteria: [
              "First-person navigation allows exploration of Ground, First, Second, and Terrace floors",
              "Lighting toggles between Day, Sunset, and Night with realistic shadow casting",
              "Room teleport shortcuts jump directly to key living spaces",
            ],
          },
          {
            id: "US-002",
            asA: "General Contractor",
            iWantTo: "inspect 2D CAD floor plans and download the exact Bill of Quantities (BoQ) spreadsheet",
            soThat: "I can accurately procure structural steel, cement, AAC blocks, and tiles without cost overruns",
            acceptanceCriteria: [
              "2D floor plans display room dimensions in feet/inches and clear square footage",
              "BoQ provides categorized metric quantities for structural steel, cement bags, blocks, and tiles",
            ],
          },
        ]
      : [
          {
            id: "US-001",
            asA: "Project Operator",
            iWantTo: "configure custom alert thresholds and view immediate status updates",
            soThat: "I can prevent system failures before they cause operational disruption",
            acceptanceCriteria: [
              "Operator can set upper/lower metric bounds in the web settings panel",
              "Alert dispatches within 3 seconds of threshold breach",
              "Incident logs display root-cause snapshot in the audit log",
            ],
          },
          {
            id: "US-002",
            asA: "Executive Stakeholder",
            iWantTo: "download comprehensive weekly health and telemetry reports",
            soThat: "I can present quantitative performance indicators to investors and partners",
            acceptanceCriteria: [
              "Report generation completes in under 5 seconds",
              "PDF contains visual charts and executive summary",
            ],
          },
        ],
  };

  // Generate Stage 3: Tech Stack
  const techStack = {
    architectureStyle: archStyle,
    frontend: [
      {
        name: "Next.js 15 & React 19",
        category: "Frontend Framework",
        purpose: "Server Components, App Router streaming, fast SSR/SSG and client interactivity",
        rationale: "Exceptional developer velocity, built-in routing, image optimization, and universal TypeScript support.",
        alternatives: ["Remix", "Vite + React SPA", "SvelteKit"],
      },
      {
        name: "Tailwind CSS & Shadcn/UI",
        category: "Design System",
        purpose: "Rapid responsive styling with atomic CSS tokens and accessible primitives",
        rationale: "Zero-runtime CSS overhead with full theme customization and dark mode support.",
        alternatives: ["Chakra UI", "MUI", "Vanilla CSS Modules"],
      },
      {
        name: "Lucide & Three.js",
        category: "Visuals & Icons",
        purpose: "Futuristic vector iconography and interactive 3D telemetry rendering",
        rationale: "Lightweight tree-shakable icons paired with WebGL graphics for rich data presentation.",
        alternatives: ["Heroicons", "Babylon.js"],
      },
    ],
    backend: [
      {
        name: beTech,
        category: "Backend Engine",
        purpose: "Handle business logic, secure API routes, streaming webhooks, and background queues",
        rationale: "High concurrency, type-safe RPC contracts with frontend, and mature package ecosystem.",
        alternatives: ["Go Fiber", "Python FastAPI", "NestJS"],
      },
      {
        name: "Zod & TypeScript",
        category: "Validation & Typing",
        purpose: "Runtime schema validation and end-to-end type safety",
        rationale: "Eliminates runtime errors and prevents malformed client inputs from reaching database layers.",
        alternatives: ["Yup", "Joi", "TypeBox"],
      },
    ],
    database: [
      {
        name: dbTech,
        category: "Primary Datastore",
        purpose: "Relational persistence with ACID transactions, indexing, and JSONB document capabilities",
        rationale: "Rock-solid reliability, powerful extensions, and seamless Prisma ORM integration.",
        alternatives: ["MySQL 8.0", "CockroachDB", "MongoDB Atlas"],
      },
      {
        name: "Redis 7.2",
        category: "In-Memory Cache & Pub/Sub",
        purpose: "Session storage, rate limiting, and real-time event broadcasting",
        rationale: "Sub-millisecond query responses and distributed locking mechanism.",
        alternatives: ["Memcached", "DragonflyDB", "KeyDB"],
      },
    ],
    devops: [
      {
        name: "Docker & Container Registry",
        category: "Containerization",
        purpose: "Reproducible builds across development, staging, and production environments",
        rationale: "Isolates runtime dependencies and guarantees identical execution in cloud clusters.",
        alternatives: ["Podman", "Nixpacks"],
      },
      {
        name: "GitHub Actions CI/CD",
        category: "Automation Pipeline",
        purpose: "Automated linting, test suite execution, Docker image push, and zero-downtime deployment",
        rationale: "Native GitHub repository integration with granular secret management.",
        alternatives: ["GitLab CI", "CircleCI", "ArgoCD"],
      },
    ],
    ...(isAI
      ? {
          aiMl: [
            {
              name: "PyTorch & HuggingFace Transformers",
              category: "AI / ML Framework",
              purpose: "Deep learning model development, fine-tuning, and ONNX runtime export",
              rationale: "Industry standard for modern AI architectures with extensive pretrained model libraries.",
              alternatives: ["TensorFlow", "vLLM", "Triton Inference Server"],
            },
            {
              name: "pgvector & LangChain",
              category: "Vector Database & Orchestration",
              purpose: "Embedding vector similarity search and retrieval-augmented generation (RAG)",
              rationale: "Keeps relational data and vector embeddings in a single resilient PostgreSQL instance.",
              alternatives: ["Pinecone", "Qdrant", "ChromaDB"],
            },
          ],
        }
      : {}),
  };

  // Generate Stage 4: Architecture
  const mermaidArch = `graph TB
    subgraph ClientLayer ["Client Presentation Layer"]
      UserWeb["Next.js Responsive Web App\\n(Desktop & Tablet)"]
      UserMob["Progressive Web App\\n(Mobile Edge)"]
    end

    subgraph GatewayLayer ["Edge & API Gateway"]
      CDN["Cloudflare Edge CDN & WAF"]
      APIGateway["Fastify / Next.js Gateway\\n(JWT Validation & Rate Limit)"]
    end

    subgraph ServiceLayer ["Core Application Services"]
      AuthSvc["Auth & RBAC Service"]
      CoreSvc["Core Business Logic Engine"]
      ${isAI ? 'AISvc["AI Inference & Vector Search Engine"]' : 'AnalyticsSvc["Analytics & Aggregation Service"]'}
      NotificationSvc["Notification & Alert Worker"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
      PostgresDB[("PostgreSQL 16\\nPrimary ACID Database")]
      RedisCache[("Redis 7.2\\nCache & Pub/Sub")]
      ObjectStorage[("S3 / Cloud Storage\\nAssets & Reports")]
    end

    UserWeb --> CDN
    UserMob --> CDN
    CDN --> APIGateway
    APIGateway --> AuthSvc
    APIGateway --> CoreSvc
    ${isAI ? 'CoreSvc --> AISvc' : 'CoreSvc --> AnalyticsSvc'}
    CoreSvc --> NotificationSvc
    CoreSvc --> PostgresDB
    CoreSvc --> RedisCache
    AuthSvc --> PostgresDB
    ${isAI ? 'AISvc --> PostgresDB' : 'AnalyticsSvc --> PostgresDB'}
    NotificationSvc --> ObjectStorage`;

  const architecture = {
    overview: `The system adopts a high-performance ${archStyle}. Client traffic enters via an Edge CDN and WAF, which terminates TLS 1.3 and protects against DDoS attacks. Verified requests pass through an API Gateway responsible for JWT token validation, rate-limiting, and request routing to core business services. Data is persisted in PostgreSQL with Redis serving sub-millisecond hot caches.`,
    diagramMermaid: mermaidArch,
    components: [
      {
        id: "comp-1",
        name: "Next.js Presentation Front",
        type: "Client" as const,
        description: "Responsive web client delivering real-time dashboards, voice-to-text input, and 3D telemetry visualization.",
        technologies: ["Next.js 15", "React 19", "Tailwind CSS", "Framer Motion"],
        connectsTo: ["Edge Gateway"],
      },
      {
        id: "comp-2",
        name: "Edge API Gateway",
        type: "Gateway" as const,
        description: "Validates incoming Bearer tokens, applies token-bucket rate limiting, and routes requests.",
        technologies: ["Node.js", "Zod", "CORS", "Helmet"],
        connectsTo: ["Auth Service", "Core Engine", "Redis Cache"],
      },
      {
        id: "comp-3",
        name: "Core Business Engine",
        type: "Service" as const,
        description: "Executes domain logic, orchestrates data validation, and manages operational state transitions.",
        technologies: ["TypeScript", "Prisma ORM"],
        connectsTo: ["PostgreSQL Database", "Redis Cache", "Notification Worker"],
      },
      {
        id: "comp-4",
        name: "PostgreSQL Primary Datastore",
        type: "Database" as const,
        description: "ACID-compliant relational store with foreign key constraints, connection pooling, and automated backups.",
        technologies: ["PostgreSQL 16", "PgBouncer"],
        connectsTo: [],
      },
      {
        id: "comp-5",
        name: "Redis In-Memory Bus",
        type: "Cache" as const,
        description: "High-speed caching for active sessions, websocket presence, and publish/subscribe alert channels.",
        technologies: ["Redis 7.2", "Upstash"],
        connectsTo: [],
      },
      ...(isAI
        ? [
            {
              id: "comp-6",
              name: "AI Inference & Embeddings Worker",
              type: "AI Engine" as const,
              description: "Executes model inference and vector similarity lookups for predictive analytics.",
              technologies: ["Python 3.11", "PyTorch", "pgvector"],
              connectsTo: ["PostgreSQL Database"],
            },
          ]
        : []),
    ],
    communicationProtocols: [
      "HTTPS / TLS 1.3 for all REST API endpoints",
      "WebSockets (WSS) / Server-Sent Events (SSE) for real-time telemetry streaming",
      ...(isIoT ? ["MQTT / MQTTS with QoS 1 for sensor-to-broker communication"] : []),
      "Internal gRPC or Type-safe RPC for intra-cluster communication",
    ],
    deploymentStrategy: "Automated blue-green deployments using Docker containers managed via GitHub Actions and cloud PaaS / Kubernetes with zero downtime.",
    securityMeasures: [
      "Strict Content-Security-Policy (CSP) headers and HTTP Strict Transport Security (HSTS)",
      "Argon2id password hashing and short-lived JWT access tokens with rotating refresh tokens",
      "Parameterized database queries via Prisma ORM preventing SQL injection",
      "Encrypted environment secrets and automated dependency vulnerability scanning",
    ],
  };

  // Generate Stage 5: Database Design
  const sqlSchema = isCivil
    ? `-- Generated Architectural Specification & Civil Bill of Quantities (BoQ)
-- Project: ${title}
-- Standards: IS 456 / IBC Structural Design & Schedule of Finishes

-- 1. Room Dimension & Finish Schedule
CREATE TABLE room_schedule (
    id VARCHAR(50) PRIMARY KEY,
    floor_level VARCHAR(50) NOT NULL,
    room_name VARCHAR(100) NOT NULL,
    width_ft NUMERIC(5,2) NOT NULL,
    depth_ft NUMERIC(5,2) NOT NULL,
    clear_height_ft NUMERIC(4,2) DEFAULT 10.0,
    area_sqft NUMERIC(8,2) NOT NULL,
    flooring_finish VARCHAR(100) NOT NULL,
    wall_treatment VARCHAR(100) NOT NULL,
    ceiling_treatment VARCHAR(100) NOT NULL,
    cove_lighting_installed BOOLEAN DEFAULT TRUE
);

-- 2. Schedule of Doors & Architectural Windows
CREATE TABLE door_window_schedule (
    opening_tag VARCHAR(20) PRIMARY KEY,
    category VARCHAR(20) CHECK (category IN ('DOOR', 'WINDOW', 'VENTILATOR')),
    location_room VARCHAR(100) NOT NULL,
    width_ft NUMERIC(4,2) NOT NULL,
    height_ft NUMERIC(4,2) NOT NULL,
    sill_level_ft NUMERIC(4,2) DEFAULT 0.0,
    lintel_level_ft NUMERIC(4,2) DEFAULT 7.0,
    frame_material VARCHAR(150) NOT NULL,
    glazing_spec VARCHAR(150) NOT NULL,
    hardware_finish VARCHAR(100) DEFAULT 'Brushed Stainless Steel'
);

-- 3. Civil Quantity Survey & Materials (BoQ)
CREATE TABLE civil_bill_of_quantities (
    item_no SERIAL PRIMARY KEY,
    trade_division VARCHAR(100) NOT NULL,
    work_description TEXT NOT NULL,
    estimated_quantity NUMERIC(10,2) NOT NULL,
    measurement_unit VARCHAR(20) NOT NULL,
    unit_rate_usd NUMERIC(10,2) NOT NULL,
    total_amount_usd NUMERIC(12,2) NOT NULL
);

-- Seed Schedule Data
INSERT INTO room_schedule VALUES
('GF-LIV', 'Ground Floor', 'Living & Reception Hall', 11.0, 11.0, 10.0, 121.0, 'Italian Statuario Marble', 'Satin Emulsion with Timber Slats', 'Gypsum False Ceiling with LED Cove', true),
('GF-KIT', 'Ground Floor', 'Modular Kitchen & Dining', 11.0, 6.0, 10.0, 66.0, 'Anti-Skid Vitrified Tile', 'Glazed Ceramic Dado Tiles', 'Moisture-Resistant Ceiling', true),
('FF-LOUNG', 'First Floor', 'Family Lounge & Media', 11.0, 10.0, 10.0, 110.0, 'Hardwood Oak Flooring', 'Textured Accent Wall', 'Flush Ceiling with Downlights', true),
('SF-MAST', 'Second Floor', 'Master Bedroom Suite', 11.0, 11.0, 10.0, 121.0, 'Teak Wood Plank Flooring', 'Zero-VOC Luxury Emulsion', 'Acoustic Ceiling Treatment', true),
('TF-ROOF', 'Terrace', 'Rooftop Sky Lounge', 18.0, 15.0, 3.5, 270.0, 'Weatherproof Mosaic Tiles', 'Parapet Wall with Water-shield', 'Open Pergola Louvers', false);
`
    : `-- Generated Database DDL for ${title}
-- Engine: PostgreSQL 16+

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users & Authentication
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(50) DEFAULT 'MEMBER' CHECK (role IN ('ADMIN', 'OPERATOR', 'MEMBER')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- 2. Core Project Records
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'ARCHIVED')),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);

-- 3. Telemetry & Entity Data Stream
CREATE TABLE telemetry_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    metric_type VARCHAR(100) NOT NULL,
    numeric_value DOUBLE PRECISION NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_telemetry_project_metric ON telemetry_records(project_id, metric_type);
CREATE INDEX idx_telemetry_recorded_at ON telemetry_records(recorded_at DESC);

-- 4. Audit & Alert Logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id UUID,
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
`;

  const mermaidEr = isCivil
    ? `erDiagram
    ROOM_SCHEDULE ||--o{ DOOR_WINDOW_SCHEDULE : contains
    ROOM_SCHEDULE ||--o{ CIVIL_BILL_OF_QUANTITIES : requires

    ROOM_SCHEDULE {
        string id PK
        string floor_level
        string room_name
        float width_ft
        float depth_ft
        float area_sqft
        string flooring_finish
    }

    DOOR_WINDOW_SCHEDULE {
        string opening_tag PK
        string location_room
        string category
        float width_ft
        float height_ft
        string frame_material
        string glazing_spec
    }

    CIVIL_BILL_OF_QUANTITIES {
        int item_no PK
        string trade_division
        text work_description
        float estimated_quantity
        string measurement_unit
        float total_amount_usd
    }`
    : `erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ TELEMETRY_RECORDS : generates
    USERS ||--o{ AUDIT_LOGS : performs

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role
        boolean is_active
        timestamp created_at
    }

    PROJECTS {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string status
        jsonb metadata
        timestamp created_at
    }

    TELEMETRY_RECORDS {
        uuid id PK
        uuid project_id FK
        string metric_type
        float numeric_value
        jsonb payload
        timestamp recorded_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string action
        string entity_name
        uuid entity_id
        timestamp created_at
    }`;

  const databaseDesign = isCivil
    ? {
        databaseType: "Relational (PostgreSQL/MySQL)" as const,
        diagramMermaid: mermaidEr,
        sqlSchema,
        entities: [
          {
            name: "room_schedule",
            description: "Coordinated architectural room inventory, dimensions, and schedule of finishes.",
            fields: [
              { name: "id", type: "VARCHAR(50)", isPrimary: true, description: "Unique Room Tag (e.g., GF-LIV)" },
              { name: "floor_level", type: "VARCHAR(50)", description: "Floor level (Ground, First, Second, Terrace)" },
              { name: "room_name", type: "VARCHAR(100)", description: "Functional space identification" },
              { name: "area_sqft", type: "NUMERIC(8,2)", description: "Carpet area in square feet" },
              { name: "flooring_finish", type: "VARCHAR(100)", description: "Specified floor material specification" },
            ],
            relations: ["1-to-many with door_window_schedule", "Associated with civil_bill_of_quantities"],
          },
          {
            name: "door_window_schedule",
            description: "Opening schedule detailing fenestration sizes, lintel levels, frames, and glazing specs.",
            fields: [
              { name: "opening_tag", type: "VARCHAR(20)", isPrimary: true, description: "Tag (e.g., D1, W1, V1)" },
              { name: "category", type: "VARCHAR(20)", description: "Door, Window, or Ventilator" },
              { name: "width_ft", type: "NUMERIC(4,2)", description: "Clear opening width in feet" },
              { name: "height_ft", type: "NUMERIC(4,2)", description: "Clear opening height in feet" },
              { name: "frame_material", type: "VARCHAR(150)", description: "Profile material (UPVC/Aluminum/Teak)" },
            ],
            relations: ["Belongs to room_schedule"],
          },
          {
            name: "civil_bill_of_quantities",
            description: "Detailed estimation of steel, cement, masonry blocks, sand, and finish quantities.",
            fields: [
              { name: "item_no", type: "SERIAL", isPrimary: true, description: "Item sequence number" },
              { name: "trade_division", type: "VARCHAR(100)", description: "Trade (RCC, Masonry, Waterproofing, Finishes)" },
              { name: "estimated_quantity", type: "NUMERIC(10,2)", description: "Estimated material/work quantity" },
              { name: "unit_rate_usd", type: "NUMERIC(10,2)", description: "Estimated unit contractor rate" },
              { name: "total_amount_usd", type: "NUMERIC(12,2)", description: "Total line item cost" },
            ],
            relations: ["Associated with room_schedule"],
          },
        ],
        indexRecommendations: [
          "CREATE INDEX idx_room_floor ON room_schedule(floor_level) for rapid floor-wise BoQ calculations",
          "CREATE INDEX idx_opening_category ON door_window_schedule(category) for joinery procurement",
        ],
      }
    : {
        databaseType: "Relational (PostgreSQL/MySQL)" as const,
        diagramMermaid: mermaidEr,
        sqlSchema,
        entities: [
          {
            name: "users",
            description: "Stores authorized user credentials, security role, and profile information.",
            fields: [
              { name: "id", type: "UUID", isPrimary: true, description: "Primary unique identifier" },
              { name: "email", type: "VARCHAR(255)", isNullable: false, description: "Unique account email address" },
              { name: "password_hash", type: "VARCHAR(255)", isNullable: false, description: "Argon2id password hash" },
              { name: "role", type: "VARCHAR(50)", description: "Role-based access level" },
              { name: "created_at", type: "TIMESTAMPTZ", description: "Account creation timestamp" },
            ],
            relations: ["1-to-many with projects", "1-to-many with audit_logs"],
          },
          {
            name: "projects",
            description: "Primary workspace container for the user's domain instances.",
            fields: [
              { name: "id", type: "UUID", isPrimary: true, description: "Unique project ID" },
              { name: "user_id", type: "UUID", isForeign: true, description: "Owner user ID" },
              { name: "title", type: "VARCHAR(200)", description: "Project title" },
              { name: "status", type: "VARCHAR(50)", description: "Lifecycle status" },
              { name: "metadata", type: "JSONB", description: "Dynamic configuration and properties" },
            ],
            relations: ["Belongs to users", "1-to-many with telemetry_records"],
          },
          {
            name: "telemetry_records",
            description: "High-frequency operational metrics, sensor streams, or analytics events.",
            fields: [
              { name: "id", type: "UUID", isPrimary: true, description: "Record ID" },
              { name: "project_id", type: "UUID", isForeign: true, description: "Associated project" },
              { name: "metric_type", type: "VARCHAR(100)", description: "Metric identifier" },
              { name: "numeric_value", type: "DOUBLE PRECISION", description: "Quantified metric value" },
              { name: "recorded_at", type: "TIMESTAMPTZ", description: "Time of measurement" },
            ],
            relations: ["Belongs to projects"],
          },
        ],
        indexRecommendations: [
          "CREATE INDEX idx_users_email ON users(email) for sub-1ms login lookups",
          "CREATE INDEX idx_telemetry_time ON telemetry_records(project_id, recorded_at DESC) for lightning-fast chart rendering",
          "CREATE INDEX idx_audit_logs_user ON audit_logs(user_id) for security review speed",
        ],
      };

  // Generate Stage 6: API Specifications
  const apiSpecs = isCivil
    ? {
        baseUrl: "https://bms.residence.local/api/v1",
        authType: "JWT Bearer" as const,
        endpoints: [
          {
            method: "GET" as const,
            path: "/smart-home/zones",
            summary: "Query real-time status of all architectural zones (Ground Living, Lounge, Master Suite, Rooftop Terrace)",
            authRequired: true,
            responseBodySchema: `{\n  "zones": [\n    {\n      "id": "GF-LIV",\n      "name": "Ground Living Room",\n      "temperature": 22.5,\n      "lightingScene": "Warm Ambient",\n      "occupancy": true\n    },\n    {\n      "id": "SF-MAST",\n      "name": "Master Suite",\n      "temperature": 21.0,\n      "lightingScene": "Relaxed Evening",\n      "occupancy": false\n    }\n  ]\n}`,
            errorCodes: [{ code: 401, description: "Unauthorized device certificate" }],
          },
          {
            method: "POST" as const,
            path: "/smart-home/scenes/activate",
            summary: "Activate architectural lighting & ambiance preset (Evening, Welcome, Day Natural, Cinema)",
            authRequired: true,
            requestBodySchema: `{\n  "sceneName": "Evening Golden Hour",\n  "targetZones": ["GF-LIV", "FF-LOUNG", "TF-ROOF"],\n  "coveLightDimPercent": 65\n}`,
            responseBodySchema: `{\n  "success": true,\n  "activatedScene": "Evening Golden Hour",\n  "transitionDurationSec": 2.5\n}`,
            errorCodes: [{ code: 400, description: "Unknown scene preset" }],
          },
          {
            method: "PUT" as const,
            path: "/smart-home/hvac/climate",
            summary: "Set zoned multi-split VRF temperature setpoints and ventilation damper positions",
            authRequired: true,
            requestBodySchema: `{\n  "zoneId": "SF-MAST",\n  "setpointCelsius": 22.0,\n  "mode": "ECO_AUTO",\n  "freshAirDamperPercent": 40\n}`,
            responseBodySchema: `{\n  "status": "UPDATED",\n  "currentTemp": 23.2,\n  "targetTemp": 22.0\n}`,
            errorCodes: [{ code: 404, description: "Zone not found" }],
          },
          {
            method: "POST" as const,
            path: "/smart-home/access/entry",
            summary: "Control motorized biometric main pivot door lock and perimeter access gate",
            authRequired: true,
            requestBodySchema: `{\n  "doorId": "ENTRY_PIVOT_DOOR",\n  "action": "UNLOCK",\n  "autoRelockDelaySeconds": 15\n}`,
            responseBodySchema: `{\n  "doorStatus": "UNLOCKED",\n  "timestamp": "2026-10-28T18:00:00Z"\n}`,
            errorCodes: [{ code: 403, description: "Insufficient access privileges" }],
          },
        ],
      }
    : {
        baseUrl: "https://api.voice2blueprint.io/v1",
        authType: "JWT Bearer" as const,
        endpoints: [
          {
            method: "POST" as const,
            path: "/auth/login",
            summary: "Authenticate user and issue short-lived JWT access and refresh tokens",
            authRequired: false,
            requestBodySchema: `{\n  "email": "user@domain.com",\n  "password": "SecurePassword123!"\n}`,
            responseBodySchema: `{\n  "accessToken": "eyJhbGciOi...",\n  "expiresIn": 900,\n  "user": { "id": "uuid", "role": "OPERATOR" }\n}`,
            errorCodes: [
              { code: 400, description: "Invalid email format or missing fields" },
              { code: 401, description: "Invalid credentials" },
              { code: 429, description: "Too many login attempts; retry in 5 minutes" },
            ],
          },
          {
            method: "GET" as const,
            path: "/projects",
            summary: "Retrieve paginated list of projects with filtering by domain and status",
            authRequired: true,
            responseBodySchema: `{\n  "data": [\n    {\n      "id": "uuid",\n      "title": "${title}",\n      "status": "ACTIVE",\n      "createdAt": "2026-10-28T00:00:00Z"\n    }\n  ],\n  "total": 1,\n  "page": 1\n}`,
            errorCodes: [{ code: 401, description: "Unauthorized access token" }],
          },
          {
            method: "POST" as const,
            path: "/projects",
            summary: "Create a new project workspace and trigger initial synthesis",
            authRequired: true,
            requestBodySchema: `{\n  "title": "${title}",\n  "description": "${description.slice(0, 100)}",\n  "domain": "${domain}"\n}`,
            responseBodySchema: `{\n  "id": "uuid",\n  "status": "INITIALIZED",\n  "createdAt": "2026-10-28T00:00:00Z"\n}`,
            errorCodes: [
              { code: 400, description: "Validation failure on input fields" },
              { code: 401, description: "Unauthorized" },
            ],
          },
          {
            method: "POST" as const,
            path: "/telemetry/ingest",
            summary: "Ingest batch telemetry or event records with schema validation",
            authRequired: true,
            requestBodySchema: `{\n  "projectId": "uuid",\n  "records": [\n    {\n      "metricType": "status_heartbeat",\n      "value": 98.4,\n      "timestamp": "2026-10-28T12:00:00Z"\n    }\n  ]\n}`,
            responseBodySchema: `{\n  "success": true,\n  "ingestedCount": 1\n}`,
            errorCodes: [
              { code: 400, description: "Invalid metric value format" },
              { code: 403, description: "Forbidden - user does not own project" },
            ],
          },
        ],
      };

  // Generate Stage 7: Workflows
  const mermaidFlowchart = isCivil
    ? `flowchart TD
    SiteMobilization([1. Site Mobilization & Soil Testing]) --> Excavation[2. Earthwork & Footing Excavation]
    Excavation --> Substructure[3. RCC Column Footings & Plinth Beams]
    Substructure --> Superstructure[4. RCC Slab Casting G + 1 + 2 + Terrace]
    Superstructure --> Masonry[5. AAC Block Perimeter & Partition Masonry]
    Masonry --> MEP[6. Concealed Plumbing, Electrical & HVAC Rough-ins]
    MEP --> Plastering[7. Internal Gypsum Plaster & External Sand-Face Stucco]
    Plastering --> Finishes[8. Flooring, Door/Window Joinery, Paint & Handover]
    Finishes --> Ready([Ready for Occupancy])`
    : `flowchart TD
    Start([User Initiates Action]) --> InputCheck{Input Valid?}
    InputCheck -- No --> ShowError[Return 400 Validation Error]
    ShowError --> Retry([User Corrects Input])

    InputCheck -- Yes --> AuthCheck{JWT Valid & Permitted?}
    AuthCheck -- No --> AuthFail[Return 401 / 403 Forbidden]

    AuthCheck -- Yes --> Ingest[Ingest & Process Request]
    Ingest --> WriteDB[(Persist to PostgreSQL)]
    WriteDB --> CacheUpdate[(Invalidate Redis Cache)]
    CacheUpdate --> TriggerEvent[Emit Async Event to Bus]

    TriggerEvent --> AlertCheck{Threshold Breached?}
    AlertCheck -- Yes --> DispatchAlert[Send Real-Time Push Notification & Webhook]
    AlertCheck -- No --> LogAudit[Log Audit Record]
    DispatchAlert --> LogAudit

    LogAudit --> ReturnSuccess([Return 200 OK Response to Client])`;

  const workflows = isCivil
    ? {
        diagramMermaid: mermaidFlowchart,
        workflows: [
          {
            id: "CONST-001",
            title: "Superstructure RCC Casting & Curing Lifecycle",
            description: "Phased column and floor slab casting sequence conforming to IS 456 / IBC code standards.",
            steps: [
              "Erect precision steel shuttering and scaffolding with laser leveling",
              "Tie Fe 500D TMT reinforcement rebars with specified concrete cover spacers (25mm slab, 40mm column)",
              "Place electrical fan boxes and conduit drop pipes before pour",
              "Pour M25 / M30 grade Ready-Mix Concrete with needle vibrator compaction",
              "Maintain continuous wet pond curing for 14 days minimum",
            ],
          },
          {
            id: "CONST-002",
            title: "Finishing, Glazing & Smart Joinery Installation",
            description: "Interior dry-construction, marble installation, and acoustic window fitting.",
            steps: [
              "Apply 2-coat crystalline waterproofing slurry on all sunken bathroom slabs and open terrace",
              "Install UPVC / thermal-break aluminum soundproof window frames with expanding foam anchor seal",
              "Lay Italian Statuario marble in living zones and teak laminate planks in bedroom suites",
              "Install biometric pivot entrance door and smart lighting bus controllers",
            ],
          },
        ],
        errorRecoveryPaths: [
          "Honeycombing or segregation detected after formwork de-shuttering: Chipping down to sound concrete and pressure grouting with non-shrink polymer repair mortar.",
          "Groundwater seepage encountered during foundation excavation: Deploy submersible dewatering pumps and apply perimeter bentonite waterproofing slurry.",
          "Curing crack prevention: Apply hessian cloth wet wrapping with continuous mist sprays.",
        ],
      }
    : {
        diagramMermaid: mermaidFlowchart,
        workflows: [
          {
            id: "WF-001",
            title: "End-to-End Ingestion & Processing Pipeline",
            description: "The primary lifecycle when client sends telemetry or operational commands.",
            steps: [
              "Client signs request with Bearer JWT token and posts JSON payload",
              "API Gateway checks rate limits and executes Zod schema validation",
              "Engine commits record to PostgreSQL with ACID isolation",
              "Redis hot cache is updated and WebSocket notification is dispatched",
              "Audit logger writes tamper-evident entry to security log",
            ],
          },
          {
            id: "WF-002",
            title: "Automated Incident Escalation Workflow",
            description: "Triggered whenever an anomaly or threshold violation is detected.",
            steps: [
              "Worker evaluates incoming data against user-defined alert policies",
              "If anomaly persists for > 2 evaluation cycles, incident is opened",
              "Alert engine dispatches high-priority webhook to Slack/Email",
              "Dashboard displays visual warning banner with 1-click remediation action",
            ],
          },
        ],
        errorRecoveryPaths: [
          "Database connection drop: Connection pool auto-reconnects with exponential backoff (1s, 2s, 4s, max 30s).",
          "Network timeout during external API dispatch: Request payload moves to dead-letter queue (DLQ) for automated retry up to 5 times.",
          "Client offline state: Local IndexedDB queue buffers user edits and synchronizes automatically upon reconnect.",
        ],
      };

  // Generate Stage 8: AI/ML Pipeline (if relevant)
  let aiMlPipeline = undefined;
  if (isAI || isIoT || isHealthcare || isAgri) {
    aiMlPipeline = {
      problemFormulation: `Develop a predictive and analytical inference engine capable of classifying, forecasting, and detecting anomalies within ${domain} data streams with >95% accuracy and <100ms inference latency.`,
      dataRequirements: [
        "Historical operational data logs with timestamps and ground-truth event labels",
        "Sensor telemetry or tabular feature metrics normalized to standardized ranges",
        "Cleaned text or metadata embeddings generated with domain-specific tokenizers",
        "Minimum dataset volume of 100,000 verified records for robust generalization",
      ],
      dataPreprocessing: [
        "Missing value imputation using forward-fill for time-series and median for continuous features",
        "Z-score outlier detection and boundary clamping to prevent gradient explosion",
        "Categorical one-hot encoding and min-max feature scaling between [0, 1]",
        "Stratified 80/10/10 split for training, validation, and out-of-sample test sets",
      ],
      featureEngineering: [
        "Rolling moving averages and exponential smoothing across 1-hour and 24-hour windows",
        "Fourier transform frequency components to detect cyclic daily/weekly patterns",
        "Cross-feature interaction ratios between critical telemetry variables",
      ],
      recommendedModels: [
        {
          modelName: "LightGBM / XGBoost Regressor & Classifier",
          type: "Gradient Boosted Decision Trees",
          pros: "Extremely fast inference (<5ms), handles tabular data with missing values, low RAM footprint",
          cons: "Does not capture complex unstructured spatial or sequential patterns natively",
        },
        {
          modelName: "Temporal Convolutional Network (TCN) or LSTM",
          type: "Deep Sequential Model",
          pros: "Captures long-term temporal dependencies and anomaly spikes across multi-variate sensors",
          cons: "Requires GPU acceleration for training and higher memory overhead during deployment",
        },
      ],
      trainingStrategy: "Perform 5-fold cross-validation with Optuna hyperparameter tuning optimizing for F1-score and low latency.",
      evaluationMetrics: [
        "Precision, Recall, and Macro-averaged F1 Score (>0.94 target)",
        "Mean Absolute Percentage Error (MAPE < 4.5% for continuous forecasting)",
        "P99 Model Inference Latency under 50ms per batch of 32 items",
      ],
      deploymentAndServing: "Export trained model to ONNX Runtime format. Serve via FastAPI with Triton Inference Server or lightweight Docker container on AWS ECS.",
      monitoringAndDrift: "Deploy Evidently AI / Prometheus metrics tracking Population Stability Index (PSI) and Kolmogorov-Smirnov test to detect data drift every 24 hours.",
      ethicalConsiderations: [
        "Ensure training datasets do not introduce bias against specific demographics or operating regions.",
        "Maintain human-in-the-loop overrides for high-severity automated actions.",
      ],
    };
  }

  // Generate Stage 9: Feasibility Analysis
  const feasibility = {
    overallScore: 88,
    technicalFeasibility: {
      score: 92,
      rationale: "All architectural components rely on proven, production-hardened open-source software (Next.js, PostgreSQL, Redis, Docker). No unproven scientific breakthroughs are required.",
    },
    financialFeasibility: {
      score: 85,
      rationale: "Initial MVP infrastructure costs are under $100/month on modern cloud PaaS. Unit economics improve significantly as user volume grows.",
    },
    operationalFeasibility: {
      score: 87,
      rationale: "Clear user roles, automated CI/CD pipelines, and intuitive UI allow small engineering teams (2-4 developers) to deploy and maintain the platform.",
    },
    majorRisks: [
      {
        risk: "Third-party API rate limits or latency spikes during peak user traffic",
        severity: "Medium" as const,
        mitigation: "Implement Redis token caching and asynchronous background queuing with Celery/BullMQ.",
      },
      {
        risk: "Data privacy regulations (GDPR/HIPAA) compliance overhead",
        severity: "High" as const,
        mitigation: "Enforce strict row-level encryption, automated audit logs, and clear user data retention policies from day one.",
      },
      {
        risk: "Scope creep causing timeline delays beyond initial milestones",
        severity: "Medium" as const,
        mitigation: "Strictly adhere to the 4-phase MVP roadmap defined in Stage 11; defer non-critical features to v2.0.",
      },
    ],
  };

  // Generate Stage 10: Cost & Resource Estimation
  const costEstimation = {
    estimatedDevWeeks: timelineWeeks,
    teamRequirements: [
      { role: "Lead Full-Stack AI Engineer", count: 1, responsibilities: "System architecture, API design, AI integration, and core backend logic" },
      { role: "Frontend UI/UX Developer", count: 1, responsibilities: "Next.js pages, responsive dashboards, interactive 3D elements, and voice controls" },
      { role: "QA & DevOps Engineer (Part-Time)", count: 1, responsibilities: "CI/CD setup, Docker containerization, security testing, and automated test suites" },
    ],
    infrastructureCostMonthly: [
      { service: "Managed PostgreSQL (Supabase / AWS RDS)", estimatedCostUsd: "$25 - $45", tier: "Production - 2 vCPU, 4GB RAM, Automated Backups" },
      { service: "Redis Cache (Upstash / ElastiCache)", estimatedCostUsd: "$10 - $20", tier: "Standard Serverless" },
      { service: "Application Hosting (Vercel Pro / Railway)", estimatedCostUsd: "$20 - $40", tier: "Team Tier with global edge routing" },
      { service: "Object Storage & CDN (AWS S3 + Cloudflare)", estimatedCostUsd: "$5 - $15", tier: "Standard pay-as-you-go" },
      ...(isAI ? [{ service: "AI Model Inference / LLM API credits", estimatedCostUsd: "$30 - $70", tier: "Usage-based tier" }] : []),
    ],
    totalEstimatedMonthlyCloud: isAI ? "$90 - $190 / month" : "$60 - $120 / month",
  };

  // Generate Stage 11: Roadmap
  const phase1Weeks = Math.max(2, Math.round(timelineWeeks * 0.25));
  const phase2Weeks = Math.max(3, Math.round(timelineWeeks * 0.35));
  const phase3Weeks = Math.max(2, Math.round(timelineWeeks * 0.25));
  const phase4Weeks = Math.max(1, timelineWeeks - (phase1Weeks + phase2Weeks + phase3Weeks));

  const roadmap = {
    totalWeeks: timelineWeeks,
    phases: [
      {
        phase: 1,
        name: "Foundation, Schema & Authentication",
        durationWeeks: phase1Weeks,
        milestones: ["Repository initialized with TypeScript and Tailwind", "Prisma ORM schema migrated to PostgreSQL", "User authentication and RBAC operational"],
        tasks: [
          "Setup Next.js 15 repository with strict TypeScript and ESLint rules",
          "Design database models and execute initial Prisma migrations",
          "Implement JWT authentication, login/signup UI, and protected route middleware",
          "Configure Docker Compose environment for local development",
        ],
        deliverables: ["Working auth system", "Local Docker environment", "Database migrations"],
      },
      {
        phase: 2,
        name: "Core Domain Logic & Ingestion Engine",
        durationWeeks: phase2Weeks,
        milestones: ["Telemetry / data ingestion endpoints live", "Real-time dashboard rendering data streams", "Notification rules engine active"],
        tasks: [
          "Build RESTful API endpoints for primary entity CRUD and telemetry ingestion",
          "Implement Redis pub/sub and WebSocket streaming connection for live metrics",
          "Construct responsive dashboard with charts, data tables, and status pills",
          ...(isAI ? ["Integrate AI inference pipeline and model evaluation service"] : []),
        ],
        deliverables: ["Ingestion API", "Interactive live dashboard", "Alert engine"],
      },
      {
        phase: 3,
        name: "Security Hardening, Optimization & Testing",
        durationWeeks: phase3Weeks,
        milestones: ["End-to-end automated test suite passing", "Security audit clean", "P95 latency benchmark under 200ms"],
        tasks: [
          "Write comprehensive integration tests covering auth, APIs, and edge cases",
          "Apply rate limiting, CORS restrictions, and audit logging to all sensitive routes",
          "Optimize database query execution plans and add recommended indexes",
          "Conduct penetration testing and resolve identified CVEs",
        ],
        deliverables: ["Automated test suite", "Security audit report", "Performance benchmarks"],
      },
      {
        phase: 4,
        name: "Cloud Deployment & Production Launch",
        durationWeeks: Math.max(1, phase4Weeks),
        milestones: ["Zero-downtime CI/CD pipeline active", "Production environment deployed", "Documentation and runbooks finalized"],
        tasks: [
          "Configure GitHub Actions pipeline for automated builds and deployment",
          "Provision managed cloud database, Redis cluster, and DNS records",
          "Perform smoke tests in staging environment and switch DNS to live traffic",
          "Publish developer documentation and API reference manual",
        ],
        deliverables: ["Live production deployment", "CI/CD pipeline", "API documentation"],
      },
    ],
  };

  // Generate Stage 12: Code Scaffold
  const codeScaffold = {
    fileTree: `${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/route.ts
│   │   │   ├── projects/route.ts
│   │   │   └── telemetry/route.ts
│   │   ├── dashboard/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── DashboardView.tsx
│   │   ├── TelemetryChart.tsx
│   │   └── AlertBanner.tsx
│   ├── lib/
│   │   ├── db.ts
│   │   ├── auth.ts
│   │   └── validation.ts
│   └── types/
│       └── index.ts
├── prisma/
│   └── schema.prisma
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── README.md
├── package.json
└── tsconfig.json`,
    starterFiles: [
      {
        path: "src/lib/validation.ts",
        purpose: "Zod input schemas for runtime safety across all incoming API requests.",
        content: `import { z } from 'zod';

export const TelemetryIngestSchema = z.object({
  projectId: z.string().uuid(),
  metricType: z.string().min(1).max(100),
  value: z.number(),
  payload: z.record(z.any()).optional().default({}),
  recordedAt: z.string().datetime().optional()
});

export type TelemetryIngestInput = z.infer<typeof TelemetryIngestSchema>;
`,
      },
      {
        path: "src/app/api/telemetry/route.ts",
        purpose: "High-performance route handler for ingesting telemetry records with ACID safety.",
        content: `import { NextRequest, NextResponse } from 'next/server';
import { TelemetryIngestSchema } from '@/lib/validation';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = TelemetryIngestSchema.parse(json);

    const record = await prisma.telemetryRecord.create({
      data: {
        projectId: parsed.projectId,
        metricType: parsed.metricType,
        numericValue: parsed.value,
        payload: JSON.stringify(parsed.payload),
      }
    });

    return NextResponse.json({ success: true, id: record.id }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Validation failed' }, { status: 400 });
  }
}
`,
      },
      {
        path: "README.md",
        purpose: "Complete project setup, local execution, and production deployment guide.",
        content: `# ${title}

> ${summary.tagline}

## Quickstart

1. **Install Dependencies:**
   \`\`\`bash
   npm install
   \`\`\`

2. **Configure Environment:**
   \`\`\`bash
   cp .env.example .env
   \`\`\`

3. **Run Database Migrations:**
   \`\`\`bash
   npx prisma migrate dev --name init
   \`\`\`

4. **Start Development Server:**
   \`\`\`bash
   npm run dev
   \`\`\`
   Open [http://localhost:3000](http://localhost:3000) to view the application.
`,
      },
    ],
    setupCommands: [
      "npm install",
      "cp .env.example .env",
      "npx prisma db push",
      "npm run dev",
    ],
  };

  // Gap Detector Results
  const gapsAndRisks = [
    {
      category: "Security" as const,
      issue: "Missing multi-region failover policy for critical production deployments.",
      severity: "Medium" as const,
      recommendation: "Deploy a secondary read-replica in another AWS availability zone with automated route53 DNS health checks.",
    },
    {
      category: "Deployment" as const,
      issue: "Telemetry ingestion volume may spike beyond single-instance Node.js memory limits during peak bursts.",
      severity: "High" as const,
      recommendation: "Introduce an asynchronous queue buffer (Redis Streams or AWS SQS) between the API gateway and database writer worker.",
    },
    {
      category: "Data" as const,
      issue: "Telemetry table requires partitioned data retention policy to prevent unbounded disk growth.",
      severity: "Medium" as const,
      recommendation: "Implement automated PostgreSQL table partitioning by month, dropping or archiving records older than 180 days to S3 cold storage.",
    },
  ];

  // Alternative Architectures
  const alternativeArchitectures = [
    {
      name: "Budget-Friendly" as const,
      tagline: "Minimum Cost, Maximum Simplicity for MVP Validation",
      pros: ["Near-zero infrastructure costs ($20/mo)", "Single server deployment", "Fastest time-to-market (2-3 weeks)"],
      cons: ["Single point of failure", "Limited to ~200 concurrent users without degradation"],
      estimatedCost: "$15 - $30 / month",
      complexity: "Low (Solo Developer Friendly)",
      stackSummary: "Next.js + SQLite/Postgres on single VPS / Railway, basic polling instead of Redis.",
    },
    {
      name: "Balanced" as const,
      tagline: "Production-Grade Modern Modular Monolith (Recommended)",
      pros: ["Optimal balance of cost, velocity, and reliability", "Scales to 100,000+ active users", "ACID guarantees with Redis caching"],
      cons: ["Requires managed database and Redis subscriptions ($60-$120/mo)"],
      estimatedCost: "$60 - $120 / month",
      complexity: "Moderate (Standard Full-Stack Team)",
      stackSummary: "Next.js App Router, Managed PostgreSQL, Upstash Redis, Docker containers on PaaS.",
    },
    {
      name: "Scalable / Enterprise" as const,
      tagline: "High-Throughput Distributed Microservices Architecture",
      pros: ["Infinite horizontal auto-scaling", "Multi-region active-active failover", "Independent service deployments"],
      cons: ["High operational complexity", "Infrastructure costs > $350/mo", "Requires dedicated DevOps engineer"],
      estimatedCost: "$350 - $1,200 / month",
      complexity: "High (Enterprise Platform Team)",
      stackSummary: "Kubernetes (EKS/GKE), Apache Kafka event bus, Go microservices, Multi-AZ Aurora DB.",
    },
  ];

  // Synthesize Coordinated Visual Plan & Model Specification
  const { visualPlan, modelSpecification, visualDeliverables } = planVisualDeliverables(title, description, domain);

  return {
    projectId,
    version: 1,
    summary,
    requirements,
    techStack,
    architecture,
    databaseDesign,
    apiSpecs,
    workflows,
    aiMlPipeline,
    feasibility,
    costEstimation,
    roadmap,
    codeScaffold,
    gapsAndRisks,
    alternativeArchitectures,
    visualPlan,
    modelSpecification,
    visualDeliverables,
    createdAt: new Date().toISOString(),
  };
}
