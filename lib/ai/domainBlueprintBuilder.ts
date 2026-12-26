import { CompleteBlueprint } from "../types/blueprint";

export interface DomainCapabilities {
  domainKey: "agriculture" | "healthcare" | "fintech" | "ai_ml" | "iot" | "web_cloud";
  slug: string;
  hasIrrigation: boolean;
  hasDroneOrImaging: boolean;
  hasWeather: boolean;
  hasECGOrVitals: boolean;
  hasTelehealth: boolean;
  hasFraudDetection: boolean;
  hasBlockchainOrEscrow: boolean;
  hasDocumentIntel: boolean;
  hasVision: boolean;
  hasPredictiveMaintenance: boolean;
  hasOTA: boolean;
  hasMultiTenant: boolean;
  hasBilling: boolean;
  hasRealtimeStreaming: boolean;
}

export interface StructuredEntityField {
  name: string;
  sqlType: string;
  erType: string;
  isPrimary?: boolean;
  isForeign?: boolean;
  references?: string;
  description: string;
}

export interface StructuredEntity {
  name: string;
  erName: string;
  description: string;
  fields: StructuredEntityField[];
  relations: string[];
  parentEr?: { target: string; label: string };
}

export interface StructuredWorkflowGraph {
  nodes: { id: string; label: string; kind: "start" | "process" | "decision" | "store" | "end" }[];
  edges: { from: string; to: string; label?: string }[];
}

export function extractDomainCapabilities(
  title: string,
  description: string,
  domain: string
): DomainCapabilities {
  const text = `${title} ${description}`.toLowerCase();
  const domLower = domain.toLowerCase();

  let domainKey: DomainCapabilities["domainKey"] = "web_cloud";
  if (domLower.includes("agri") || domLower.includes("environment") || text.includes("crop") || text.includes("irrigation") || text.includes("soil")) {
    domainKey = "agriculture";
  } else if (domLower.includes("health") || domLower.includes("biotech") || text.includes("patient") || text.includes("cardiac") || text.includes("clinical")) {
    domainKey = "healthcare";
  } else if (domLower.includes("fintech") || domLower.includes("blockchain") || text.includes("fraud") || text.includes("payment") || text.includes("ledger") || text.includes("escrow")) {
    domainKey = "fintech";
  } else if (domLower.includes("artificial intelligence") || domLower.includes("ai & ml") || text.includes("document intelligence") || text.includes("ocr") || text.includes("rag") || text.includes("training pipeline")) {
    domainKey = "ai_ml";
  } else if (domLower.includes("iot") || domLower.includes("embedded") || text.includes("esp32") || text.includes("mqtt") || text.includes("firmware") || text.includes("equipment monitoring") || text.includes("sensor")) {
    domainKey = "iot";
  }

  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "blueprint-app";

  return {
    domainKey,
    slug,
    hasIrrigation: text.includes("irrigat") || text.includes("valve") || text.includes("soil") || text.includes("moisture"),
    hasDroneOrImaging: text.includes("drone") || text.includes("ndvi") || text.includes("satellite") || text.includes("aerial"),
    hasWeather: text.includes("weather") || text.includes("evapotranspiration") || text.includes("rain"),
    hasECGOrVitals: text.includes("ecg") || text.includes("arrhythmia") || text.includes("vital") || text.includes("cardiac") || text.includes("wearable"),
    hasTelehealth: text.includes("telehealth") || text.includes("appointment") || text.includes("video") || text.includes("triage"),
    hasFraudDetection: text.includes("fraud") || text.includes("anomaly") || text.includes("aml") || text.includes("risk"),
    hasBlockchainOrEscrow: text.includes("blockchain") || text.includes("crypto") || text.includes("escrow") || text.includes("smart contract"),
    hasDocumentIntel: text.includes("document") || text.includes("ocr") || text.includes("pdf") || text.includes("rag") || text.includes("extract"),
    hasVision: text.includes("vision") || text.includes("image") || text.includes("video") || text.includes("detection"),
    hasPredictiveMaintenance: text.includes("maintenance") || text.includes("equipment") || text.includes("vibration") || text.includes("factory") || text.includes("industrial"),
    hasOTA: text.includes("ota") || text.includes("firmware") || text.includes("esp32") || text.includes("microcontroller"),
    hasMultiTenant: text.includes("multi-tenant") || text.includes("saas") || text.includes("tenant") || text.includes("organization"),
    hasBilling: text.includes("billing") || text.includes("subscription") || text.includes("stripe") || text.includes("plan"),
    hasRealtimeStreaming: text.includes("real-time") || text.includes("realtime") || text.includes("stream") || text.includes("sub-second") || text.includes("live"),
  };
}

export function buildArchitectureMermaid(
  components: CompleteBlueprint["architecture"]["components"]
): string {
  const safeId = (name: string) =>
    name.replace(/[^a-zA-Z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");

  const lines: string[] = ["graph TB"];
  const nameToId = new Map<string, string>();

  for (const c of components) {
    const nid = safeId(c.id || c.name);
    nameToId.set(c.name, nid);
    const label = `${c.name}\\n[${c.type}: ${c.technologies.slice(0, 2).join(", ")}]`.replace(/"/g, "'");
    if (c.type === "Database" || c.type === "Cache") {
      lines.push(`  ${nid}[("${label}")]`);
    } else {
      lines.push(`  ${nid}["${label}"]`);
    }
  }

  for (const c of components) {
    const fromId = nameToId.get(c.name);
    if (!fromId) continue;
    for (const target of c.connectsTo) {
      const toId =
        nameToId.get(target) ||
        components.find((x) => x.name.toLowerCase().includes(target.toLowerCase()))?.id;
      const resolvedTo = nameToId.get(target) || (toId ? safeId(toId) : undefined);
      if (resolvedTo && resolvedTo !== fromId) {
        lines.push(`  ${fromId} --> ${resolvedTo}`);
      }
    }
  }

  return lines.join("\n");
}

export function buildDatabaseArtifacts(
  title: string,
  domain: string,
  entities: StructuredEntity[]
): CompleteBlueprint["databaseDesign"] {
  const sqlLines: string[] = [
    `-- Project-Specific PostgreSQL DDL for ${title}`,
    `-- Domain: ${domain}`,
    `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`,
    "",
  ];
  const indexRecs: string[] = [];

  for (const ent of entities) {
    sqlLines.push(`-- ${ent.description}`);
    sqlLines.push(`CREATE TABLE ${ent.name} (`);
    const colDefs = ent.fields.map((f) => {
      const pk = f.isPrimary ? " PRIMARY KEY DEFAULT uuid_generate_v4()" : "";
      const fk = f.isForeign && f.references ? ` NOT NULL REFERENCES ${f.references}(id) ON DELETE CASCADE` : "";
      const nn = !f.isPrimary && !f.isForeign ? " NOT NULL" : "";
      return `    ${f.name} ${f.sqlType}${pk}${fk}${nn}`;
    });
    colDefs.push(`    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP`);
    sqlLines.push(colDefs.join(",\n"));
    sqlLines.push(`);`);
    sqlLines.push("");

    const fkField = ent.fields.find((f) => f.isForeign);
    if (fkField) {
      indexRecs.push(
        `CREATE INDEX idx_${ent.name}_${fkField.name} ON ${ent.name}(${fkField.name}, created_at DESC);`
      );
    }
  }

  const erLines: string[] = ["erDiagram"];
  for (const ent of entities) {
    if (ent.parentEr) {
      erLines.push(`    ${ent.parentEr.target} ||--o{ ${ent.erName} : ${ent.parentEr.label}`);
    }
  }
  erLines.push("");
  for (const ent of entities) {
    erLines.push(`    ${ent.erName} {`);
    for (const f of ent.fields) {
      const keyTag = f.isPrimary ? " PK" : f.isForeign ? " FK" : "";
      erLines.push(`        ${f.erType} ${f.name}${keyTag}`);
    }
    erLines.push(`    }`);
  }

  return {
    databaseType: "Relational (PostgreSQL/MySQL)" as const,
    diagramMermaid: erLines.join("\n"),
    sqlSchema: sqlLines.join("\n"),
    entities: entities.map((e) => ({
      name: e.name,
      description: e.description,
      fields: e.fields.map((f) => ({
        name: f.name,
        type: f.sqlType,
        isPrimary: f.isPrimary,
        isForeign: f.isForeign,
        description: f.description,
      })),
      relations: e.relations,
    })),
    indexRecommendations:
      indexRecs.length > 0
        ? indexRecs
        : [`CREATE INDEX idx_${entities[0].name}_created ON ${entities[0].name}(created_at DESC);`],
  };
}

export function buildWorkflowMermaid(graph: StructuredWorkflowGraph): string {
  const lines: string[] = ["flowchart TD"];
  for (const n of graph.nodes) {
    const lbl = n.label.replace(/"/g, "'");
    if (n.kind === "start" || n.kind === "end") {
      lines.push(`    ${n.id}(["${lbl}"])`);
    } else if (n.kind === "decision") {
      lines.push(`    ${n.id}{"${lbl}"}`);
    } else if (n.kind === "store") {
      lines.push(`    ${n.id}[("${lbl}")]`);
    } else {
      lines.push(`    ${n.id}["${lbl}"]`);
    }
  }
  for (const e of graph.edges) {
    if (e.label) {
      lines.push(`    ${e.from} -- "${e.label}" --> ${e.to}`);
    } else {
      lines.push(`    ${e.from} --> ${e.to}`);
    }
  }
  return lines.join("\n");
}

export function buildDomainEntities(
  caps: DomainCapabilities
): StructuredEntity[] {
  switch (caps.domainKey) {
    case "agriculture": {
      const entities: StructuredEntity[] = [
        {
          name: "crop_field_zones",
          erName: "CROP_FIELD_ZONES",
          description: "Agricultural plots, crop varieties, soil profiles, and moisture target thresholds.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Zone ID" },
            { name: "zone_name", sqlType: "VARCHAR(120)", erType: "string", description: "Field or greenhouse sector" },
            { name: "crop_type", sqlType: "VARCHAR(80)", erType: "string", description: "Cultivated crop species" },
            { name: "target_moisture_pct", sqlType: "DOUBLE PRECISION", erType: "float", description: "Optimal volumetric moisture %" },
          ],
          relations: ["1-to-many with soil_moisture_readings", "1-to-many with irrigation_events"],
        },
        {
          name: "soil_moisture_readings",
          erName: "SOIL_MOISTURE_READINGS",
          description: "Time-series soil moisture, temperature, EC, and evapotranspiration telemetry.",
          parentEr: { target: "CROP_FIELD_ZONES", label: "records" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Reading ID" },
            { name: "zone_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "crop_field_zones", description: "Target field zone" },
            { name: "moisture_pct", sqlType: "DOUBLE PRECISION", erType: "float", description: "Measured VWC %" },
            { name: "ambient_temp_c", sqlType: "DOUBLE PRECISION", erType: "float", description: "Air/soil temperature °C" },
          ],
          relations: ["Belongs to crop_field_zones"],
        },
      ];
      if (caps.hasDroneOrImaging) {
        entities.push({
          name: "ndvi_aerial_scans",
          erName: "NDVI_AERIAL_SCANS",
          description: "Multispectral drone/satellite NDVI vegetation health indices per field zone.",
          parentEr: { target: "CROP_FIELD_ZONES", label: "captures" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Scan ID" },
            { name: "zone_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "crop_field_zones", description: "Scanned zone" },
            { name: "ndvi_mean", sqlType: "DOUBLE PRECISION", erType: "float", description: "Normalized vegetation index" },
            { name: "stress_area_pct", sqlType: "DOUBLE PRECISION", erType: "float", description: "Water-stressed canopy %" },
          ],
          relations: ["Belongs to crop_field_zones"],
        });
      } else {
        entities.push({
          name: "irrigation_valve_events",
          erName: "IRRIGATION_VALVE_EVENTS",
          description: "Automated drip/solenoid valve actuation commands and water flow volumes.",
          parentEr: { target: "CROP_FIELD_ZONES", label: "triggers" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Event ID" },
            { name: "zone_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "crop_field_zones", description: "Irrigated zone" },
            { name: "valve_state", sqlType: "VARCHAR(20)", erType: "string", description: "OPEN or CLOSED" },
            { name: "liters_dispensed", sqlType: "DOUBLE PRECISION", erType: "float", description: "Water volume in liters" },
          ],
          relations: ["Belongs to crop_field_zones"],
        });
      }
      return entities;
    }

    case "healthcare": {
      const entities: StructuredEntity[] = [
        {
          name: "patient_profiles",
          erName: "PATIENT_PROFILES",
          description: "HIPAA-encrypted patient demographics, clinical baselines, and consent flags.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Patient ID" },
            { name: "mrn_hash", sqlType: "VARCHAR(128)", erType: "string", description: "Pseudonymized Medical Record Number" },
            { name: "risk_tier", sqlType: "VARCHAR(32)", erType: "string", description: "Clinical acuity tier" },
            { name: "consent_status", sqlType: "VARCHAR(32)", erType: "string", description: "HIPAA/GDPR consent state" },
          ],
          relations: ["1-to-many with clinical_encounters", "1-to-many with vital_sign_alerts"],
        },
        {
          name: caps.hasECGOrVitals ? "ecg_telemetry_windows" : "clinical_encounters",
          erName: caps.hasECGOrVitals ? "ECG_TELEMETRY_WINDOWS" : "CLINICAL_ENCOUNTERS",
          description: caps.hasECGOrVitals
            ? "12-lead ECG waveform segments, heart rate variability, and arrhythmia inference scores."
            : "Clinician consultations, diagnostic notes, triage priority, and treatment plans.",
          parentEr: { target: "PATIENT_PROFILES", label: "generates" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Record ID" },
            { name: "patient_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "patient_profiles", description: "Patient reference" },
            { name: caps.hasECGOrVitals ? "rhythm_class" : "triage_code", sqlType: "VARCHAR(64)", erType: "string", description: "Classified clinical state" },
            { name: "confidence_score", sqlType: "DOUBLE PRECISION", erType: "float", description: "Diagnostic confidence" },
          ],
          relations: ["Belongs to patient_profiles"],
        },
        {
          name: "clinical_alerts",
          erName: "CLINICAL_ALERTS",
          description: "High-priority physician escalation alerts and audit-logged acknowledgements.",
          parentEr: { target: "PATIENT_PROFILES", label: "escalates" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Alert ID" },
            { name: "patient_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "patient_profiles", description: "Patient reference" },
            { name: "severity", sqlType: "VARCHAR(24)", erType: "string", description: "CRITICAL | HIGH | MODERATE" },
            { name: "acknowledged_by", sqlType: "VARCHAR(120)", erType: "string", description: "Attending clinician ID" },
          ],
          relations: ["Belongs to patient_profiles"],
        },
      ];
      return entities;
    }

    case "fintech": {
      const entities: StructuredEntity[] = [
        {
          name: "wallet_accounts",
          erName: "WALLET_ACCOUNTS",
          description: "Multi-currency financial accounts with KYC tier and available/held balances.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Account ID" },
            { name: "currency_code", sqlType: "VARCHAR(10)", erType: "string", description: "ISO 4217 currency" },
            { name: "kyc_tier", sqlType: "VARCHAR(24)", erType: "string", description: "Verified KYC level" },
            { name: "balance_minor_units", sqlType: "BIGINT", erType: "bigint", description: "Balance in minor currency units" },
          ],
          relations: ["1-to-many with ledger_transactions"],
        },
        {
          name: "ledger_transactions",
          erName: "LEDGER_TRANSACTIONS",
          description: "Immutable double-entry payment transfers with idempotency keys.",
          parentEr: { target: "WALLET_ACCOUNTS", label: "posts" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Transaction ID" },
            { name: "account_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "wallet_accounts", description: "Source wallet" },
            { name: "idempotency_key", sqlType: "VARCHAR(128)", erType: "string", description: "Duplicate-prevention key" },
            { name: "amount_minor_units", sqlType: "BIGINT", erType: "bigint", description: "Transfer amount" },
          ],
          relations: ["Belongs to wallet_accounts", "1-to-1 with fraud_risk_events"],
        },
        {
          name: caps.hasBlockchainOrEscrow ? "escrow_settlements" : "fraud_risk_events",
          erName: caps.hasBlockchainOrEscrow ? "ESCROW_SETTLEMENTS" : "FRAUD_RISK_EVENTS",
          description: caps.hasBlockchainOrEscrow
            ? "Smart-contract / escrow release conditions and on-chain settlement hashes."
            : "Real-time AML/fraud risk scores, velocity flags, and step-up verification decisions.",
          parentEr: { target: "LEDGER_TRANSACTIONS", label: "evaluates" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Record ID" },
            { name: "transaction_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "ledger_transactions", description: "Evaluated transaction" },
            { name: "decision", sqlType: "VARCHAR(32)", erType: "string", description: "APPROVE | CHALLENGE | BLOCK" },
            { name: "risk_score", sqlType: "DOUBLE PRECISION", erType: "float", description: "Normalized risk score 0..1" },
          ],
          relations: ["Belongs to ledger_transactions"],
        },
      ];
      return entities;
    }

    case "ai_ml": {
      const entities: StructuredEntity[] = [
        {
          name: caps.hasDocumentIntel ? "document_corpora" : "training_datasets",
          erName: caps.hasDocumentIntel ? "DOCUMENT_CORPORA" : "TRAINING_DATASETS",
          description: caps.hasDocumentIntel
            ? "Ingested PDF/document collections, chunked text segments, and pgvector embeddings."
            : "Versioned ML datasets, feature schemas, and train/val/test split manifests.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Dataset ID" },
            { name: "dataset_name", sqlType: "VARCHAR(160)", erType: "string", description: "Corpus or dataset name" },
            { name: "embedding_model", sqlType: "VARCHAR(80)", erType: "string", description: "Encoder / tokenizer identifier" },
            { name: "record_count", sqlType: "INTEGER", erType: "int", description: "Indexed chunks or samples" },
          ],
          relations: ["1-to-many with inference_jobs"],
        },
        {
          name: "inference_jobs",
          erName: "INFERENCE_JOBS",
          description: "Asynchronous/streaming AI model inference requests, latency metrics, and outputs.",
          parentEr: {
            target: caps.hasDocumentIntel ? "DOCUMENT_CORPORA" : "TRAINING_DATASETS",
            label: "executes_on",
          },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Job ID" },
            { name: "dataset_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: caps.hasDocumentIntel ? "document_corpora" : "training_datasets", description: "Source corpus/dataset" },
            { name: "model_version", sqlType: "VARCHAR(64)", erType: "string", description: "Served model tag" },
            { name: "latency_ms", sqlType: "DOUBLE PRECISION", erType: "float", description: "P95 execution latency ms" },
          ],
          relations: ["Belongs to dataset", "1-to-many with model_evaluations"],
        },
        {
          name: "model_evaluations",
          erName: "MODEL_EVALUATIONS",
          description: "Precision/recall/F1, hallucination rate, and PSI data drift benchmarks.",
          parentEr: { target: "INFERENCE_JOBS", label: "benchmarks" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Eval ID" },
            { name: "job_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "inference_jobs", description: "Evaluated job" },
            { name: "f1_score", sqlType: "DOUBLE PRECISION", erType: "float", description: "Macro F1 score" },
            { name: "drift_psi", sqlType: "DOUBLE PRECISION", erType: "float", description: "Population Stability Index" },
          ],
          relations: ["Belongs to inference_jobs"],
        },
      ];
      return entities;
    }

    case "iot": {
      const entities: StructuredEntity[] = [
        {
          name: "edge_devices",
          erName: "EDGE_DEVICES",
          description: "Provisioned IoT sensor nodes, MAC/device certificates, and firmware versions.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Device ID" },
            { name: "hardware_uid", sqlType: "VARCHAR(96)", erType: "string", description: "Unique hardware MAC/UID" },
            { name: "firmware_version", sqlType: "VARCHAR(32)", erType: "string", description: "Active OTA firmware tag" },
            { name: "status", sqlType: "VARCHAR(24)", erType: "string", description: "ONLINE | SLEEP | FAULT" },
          ],
          relations: ["1-to-many with sensor_telemetry_streams"],
        },
        {
          name: "sensor_telemetry_streams",
          erName: "SENSOR_TELEMETRY_STREAMS",
          description: caps.hasPredictiveMaintenance
            ? "High-frequency vibration, current draw, and thermal readings for equipment health."
            : "MQTT-ingested sensor measurements, battery voltage, and RSSI signal quality.",
          parentEr: { target: "EDGE_DEVICES", label: "emits" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Telemetry ID" },
            { name: "device_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "edge_devices", description: "Source device" },
            { name: "metric_name", sqlType: "VARCHAR(64)", erType: "string", description: "Measured physical quantity" },
            { name: "metric_value", sqlType: "DOUBLE PRECISION", erType: "float", description: "Calibrated sensor value" },
          ],
          relations: ["Belongs to edge_devices"],
        },
        {
          name: caps.hasPredictiveMaintenance ? "maintenance_alerts" : "firmware_ota_rollouts",
          erName: caps.hasPredictiveMaintenance ? "MAINTENANCE_ALERTS" : "FIRMWARE_OTA_ROLLOUTS",
          description: caps.hasPredictiveMaintenance
            ? "Predicted equipment failure windows and technician dispatch work orders."
            : "Staged over-the-air firmware deployment campaigns and checksum verification.",
          parentEr: { target: "EDGE_DEVICES", label: "targets" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Record ID" },
            { name: "device_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "edge_devices", description: "Target device" },
            { name: "state", sqlType: "VARCHAR(32)", erType: "string", description: "PENDING | ACTIVE | RESOLVED" },
            { name: "threshold_score", sqlType: "DOUBLE PRECISION", erType: "float", description: "Anomaly or rollout %" },
          ],
          relations: ["Belongs to edge_devices"],
        },
      ];
      return entities;
    }

    default: {
      // web_cloud
      const primaryWorkspaceTable = caps.hasMultiTenant ? "tenant_workspaces" : "app_workspaces";
      const primaryEr = caps.hasMultiTenant ? "TENANT_WORKSPACES" : "APP_WORKSPACES";
      return [
        {
          name: "users",
          erName: "USERS",
          description: "Authenticated user accounts, Argon2id credentials, and RBAC roles.",
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "User ID" },
            { name: "email", sqlType: "VARCHAR(255)", erType: "string", description: "Unique email address" },
            { name: "role", sqlType: "VARCHAR(32)", erType: "string", description: "ADMIN | MEMBER | VIEWER" },
            { name: "is_active", sqlType: "BOOLEAN", erType: "boolean", description: "Account status" },
          ],
          relations: [`1-to-many with ${primaryWorkspaceTable}`],
        },
        {
          name: primaryWorkspaceTable,
          erName: primaryEr,
          description: caps.hasMultiTenant
            ? "Isolated SaaS tenant workspaces with custom domain, quota, and plan tier."
            : "Application workspaces storing user configurations and operational state.",
          parentEr: { target: "USERS", label: "owns" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Workspace ID" },
            { name: "owner_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: "users", description: "Owner user" },
            { name: "slug", sqlType: "VARCHAR(120)", erType: "string", description: "Unique workspace slug" },
            { name: "plan_tier", sqlType: "VARCHAR(40)", erType: "string", description: "FREE | PRO | ENTERPRISE" },
          ],
          relations: ["Belongs to users", "1-to-many with activity_audit_logs"],
        },
        {
          name: "activity_audit_logs",
          erName: "ACTIVITY_AUDIT_LOGS",
          description: "Immutable tenant action logs for security compliance and webhook triggers.",
          parentEr: { target: primaryEr, label: "logs" },
          fields: [
            { name: "id", sqlType: "UUID", erType: "uuid", isPrimary: true, description: "Audit ID" },
            { name: "workspace_id", sqlType: "UUID", erType: "uuid", isForeign: true, references: primaryWorkspaceTable, description: "Target workspace" },
            { name: "action", sqlType: "VARCHAR(100)", erType: "string", description: "Executed action key" },
            { name: "actor_ip", sqlType: "VARCHAR(45)", erType: "string", description: "Client IPv4/IPv6" },
          ],
          relations: [`Belongs to ${primaryWorkspaceTable}`],
        },
      ];
    }
  }
}

export function buildDomainArchitectureComponents(
  title: string,
  domain: string,
  caps: DomainCapabilities,
  entities: StructuredEntity[]
): CompleteBlueprint["architecture"]["components"] {
  const dbSummary = entities.map((e) => e.name).join(", ");

  switch (caps.domainKey) {
    case "agriculture":
      return [
        {
          id: "ag-edge",
          name: caps.hasDroneOrImaging ? "Drone & Field Sensor Collector" : "Solar ESP32 / LoRaWAN Field Nodes",
          type: "Client",
          description: caps.hasDroneOrImaging
            ? "Captures multispectral NDVI aerial imagery and ground soil moisture telemetry."
            : "Samples capacitive soil moisture, ambient temperature, and drives latching solenoid valves.",
          technologies: caps.hasDroneOrImaging ? ["PX4 / MAVLink", "LoRaWAN", "Edge Buffer"] : ["ESP32-S3", "MQTT over TLS", "Solar MPPT"],
          connectsTo: ["MQTT Telemetry Broker"],
        },
        {
          id: "ag-broker",
          name: "MQTT Telemetry Broker",
          type: "Gateway",
          description: "Terminates mTLS device connections and routes sensor topics with QoS 1.",
          technologies: ["EMQX / Mosquitto", "TLS 1.3", "Zod"],
          connectsTo: ["Agronomy Decision Engine"],
        },
        {
          id: "ag-engine",
          name: "Agronomy Decision Engine",
          type: "Service",
          description: `Computes evapotranspiration & crop water deficits for ${title} and dispatches actuation or NDVI alerts.`,
          technologies: ["Node.js / TypeScript", ...(caps.hasWeather ? ["Open-Meteo API"] : []), "BullMQ"],
          connectsTo: ["TimescaleDB Agronomy Store", "Redis Field State Cache"],
        },
        {
          id: "ag-db",
          name: "TimescaleDB Agronomy Store",
          type: "Database",
          description: `Hypertable time-series and relational store for ${dbSummary}.`,
          technologies: ["PostgreSQL 16", "TimescaleDB"],
          connectsTo: [],
        },
        {
          id: "ag-cache",
          name: "Redis Field State Cache",
          type: "Cache",
          description: "Caches latest zone moisture snapshots and valve lockouts.",
          technologies: ["Redis 7.2"],
          connectsTo: [],
        },
      ];

    case "healthcare":
      return [
        {
          id: "hc-client",
          name: caps.hasECGOrVitals ? "12-Lead ECG Wearable & Clinician Console" : "Patient Portal & Clinician EHR Console",
          type: "Client",
          description: caps.hasECGOrVitals
            ? "Streams 250Hz ECG packets via BLE/HTTPS and renders live arrhythmia strips."
            : "Provides HIPAA-compliant patient intake, appointment scheduling, and triage dashboards.",
          technologies: ["Next.js 15", "WebSockets (WSS)", ...(caps.hasECGOrVitals ? ["WebBluetooth / BLE"] : [])],
          connectsTo: ["Zero-Trust Clinical Gateway"],
        },
        {
          id: "hc-gw",
          name: "Zero-Trust Clinical Gateway",
          type: "Gateway",
          description: "Enforces mTLS, RBAC clinician claims, PHI redaction, and rate limiting.",
          technologies: ["Node.js", "SMART on FHIR", "OAuth2 / OIDC"],
          connectsTo: ["Clinical Triage & Inference Service"],
        },
        {
          id: "hc-svc",
          name: "Clinical Triage & Inference Service",
          type: "AI Engine",
          description: caps.hasECGOrVitals
            ? "Executes sub-200ms temporal CNN arrhythmia detection and triggers cardiologist paging."
            : "Coordinates clinical encounter workflows, triage scoring, and audit logging.",
          technologies: ["Python FastAPI", "ONNX Runtime", "TypeScript"],
          connectsTo: ["Encrypted Clinical PostgreSQL", "Physician Paging Bus"],
        },
        {
          id: "hc-db",
          name: "Encrypted Clinical PostgreSQL",
          type: "Database",
          description: `AES-256 row-encrypted datastore for ${dbSummary} with immutable HIPAA audit trail.`,
          technologies: ["PostgreSQL 16", "pgcrypto"],
          connectsTo: [],
        },
        {
          id: "hc-bus",
          name: "Physician Paging Bus",
          type: "Cache",
          description: "Low-latency Redis Streams queue for critical clinical alert delivery.",
          technologies: ["Redis Streams", "HL7 FHIR"],
          connectsTo: [],
        },
      ];

    case "fintech":
      return [
        {
          id: "ft-client",
          name: "Merchant & Treasury Console",
          type: "Client",
          description: "Real-time transaction monitor, dispute workbench, and settlement reporting UI.",
          technologies: ["Next.js 15", "TypeScript", "Server-Sent Events"],
          connectsTo: ["Idempotent Payment Gateway"],
        },
        {
          id: "ft-gw",
          name: "Idempotent Payment Gateway",
          type: "Gateway",
          description: "Enforces HMAC webhook signatures, idempotency keys, and PCI-DSS tokenization.",
          technologies: ["Go / Node.js", "TLS 1.3", "Zod"],
          connectsTo: [
            "Double-Entry Ledger Engine",
            caps.hasBlockchainOrEscrow ? "Smart-Contract Escrow Engine" : "Fraud Risk Scoring Engine",
          ],
        },
        {
          id: "ft-ledger",
          name: "Double-Entry Ledger Engine",
          type: "Service",
          description: `Executes serializable ACID transfers across ${dbSummary}.`,
          technologies: ["TypeScript", "Prisma ORM"],
          connectsTo: ["Serializable Ledger PostgreSQL", "Redis Velocity Cache"],
        },
        caps.hasBlockchainOrEscrow
          ? {
              id: "ft-escrow",
              name: "Smart-Contract Escrow Engine",
              type: "Service",
              description: `Manages multi-sig escrow release conditions and on-chain settlement proofs for ${title}.`,
              technologies: ["Solidity / EVM", "Ethers.js"],
              connectsTo: ["Serializable Ledger PostgreSQL", "Redis Velocity Cache"],
            }
          : {
              id: "ft-fraud",
              name: "Fraud Risk Scoring Engine",
              type: "AI Engine",
              description: `Evaluates transaction velocity, device fingerprint, and anomaly scores in <25ms for ${title}.`,
              technologies: ["Python FastAPI", "LightGBM / ONNX", "Kafka"],
              connectsTo: ["Serializable Ledger PostgreSQL", "Redis Velocity Cache"],
            },
        {
          id: "ft-db",
          name: "Serializable Ledger PostgreSQL",
          type: "Database",
          description: `Append-only financial ledger storing ${dbSummary}.`,
          technologies: ["PostgreSQL 16", "SERIALIZABLE Isolation"],
          connectsTo: [],
        },
        {
          id: "ft-cache",
          name: "Redis Velocity Cache",
          type: "Cache",
          description: "Sliding-window rate & velocity counters plus idempotency lock keys.",
          technologies: ["Redis 7.2"],
          connectsTo: [],
        },
      ];

    case "ai_ml":
      return [
        {
          id: "ai-client",
          name: "ML Studio & Evaluation UI",
          type: "Client",
          description: caps.hasDocumentIntel
            ? "Document upload, citation-highlighted extraction viewer, and semantic search console."
            : "Dataset explorer, experiment tracking, and live inference playground.",
          technologies: ["Next.js 15", "React 19", "Streaming SSE"],
          connectsTo: ["Model Gateway & Auth Proxy"],
        },
        {
          id: "ai-gw",
          name: "Model Gateway & Auth Proxy",
          type: "Gateway",
          description: "Manages API keys, token budgets, prompt validation, and request batching.",
          technologies: ["Fastify / Node.js", "Zod"],
          connectsTo: ["Inference & Embedding Worker", "Redis Task Queue"],
        },
        {
          id: "ai-worker",
          name: "Inference & Embedding Worker",
          type: "AI Engine",
          description: caps.hasDocumentIntel
            ? "Runs OCR/PDF chunking, embedding generation, and grounded retrieval for document intelligence."
            : "Executes GPU model inference, batch evaluation, and drift benchmarking.",
          technologies: ["Python 3.11", "FastAPI", "PyTorch / vLLM", "ONNX"],
          connectsTo: ["Vector & Metadata PostgreSQL", "Object Artifact Store"],
        },
        {
          id: "ai-db",
          name: "Vector & Metadata PostgreSQL",
          type: "Database",
          description: `Stores pgvector embeddings alongside ${dbSummary}.`,
          technologies: ["PostgreSQL 16", "pgvector"],
          connectsTo: [],
        },
        {
          id: "ai-queue",
          name: "Redis Task Queue",
          type: "Cache",
          description: "Buffers asynchronous ingestion jobs and caches hot semantic query results.",
          technologies: ["Redis 7.2", "Celery / BullMQ"],
          connectsTo: [],
        },
        {
          id: "ai-s3",
          name: "Object Artifact Store",
          type: "Database",
          description: "Stores raw documents, model checkpoints, and evaluation artifacts.",
          technologies: ["S3-Compatible Storage"],
          connectsTo: [],
        },
      ];

    case "iot":
      return [
        {
          id: "iot-edge",
          name: caps.hasPredictiveMaintenance ? "Industrial PLC & Vibration Sensors" : "Embedded Edge Sensor Nodes",
          type: "Client",
          description: "Collects physical telemetry, buffers offline readings in flash, and receives OTA updates.",
          technologies: ["ESP32 / STM32", "Modbus / BLE", "MQTT"],
          connectsTo: ["MQTT Edge Ingestion Broker"],
        },
        {
          id: "iot-broker",
          name: "MQTT Edge Ingestion Broker",
          type: "Gateway",
          description: "Authenticates X.509 device certificates and fans out telemetry streams.",
          technologies: ["EMQX", "MQTTS", "Protobuf"],
          connectsTo: ["Stream & Anomaly Processor"],
        },
        {
          id: "iot-proc",
          name: "Stream & Anomaly Processor",
          type: "Service",
          description: `Evaluates thresholds for ${title}, persists ${dbSummary}, and triggers alerts.`,
          technologies: ["Go / Node.js", "TypeScript", "Zod"],
          connectsTo: ["TimescaleDB Telemetry Store", "Redis Device Shadow Cache"],
        },
        {
          id: "iot-db",
          name: "TimescaleDB Telemetry Store",
          type: "Database",
          description: `Time-series & device registry database for ${dbSummary}.`,
          technologies: ["PostgreSQL 16", "TimescaleDB"],
          connectsTo: [],
        },
        {
          id: "iot-cache",
          name: "Redis Device Shadow Cache",
          type: "Cache",
          description: "Maintains last-known device shadow state and heartbeat TTLs.",
          technologies: ["Redis 7.2"],
          connectsTo: [],
        },
      ];

    default:
      return [
        {
          id: "web-client",
          name: "Next.js Web & Portal Client",
          type: "Client",
          description: `Responsive ${domain} web interface for ${title} with SSR and role-aware views.`,
          technologies: ["Next.js 15", "React 19", "Tailwind CSS"],
          connectsTo: ["Edge CDN & API Gateway"],
        },
        {
          id: "web-gw",
          name: "Edge CDN & API Gateway",
          type: "Gateway",
          description: "Terminates TLS, validates JWT sessions, and applies per-tenant rate limits.",
          technologies: ["Cloudflare / Vercel Edge", "Zod", "JWT"],
          connectsTo: ["Multi-Tenant Application Service"],
        },
        {
          id: "web-svc",
          name: "Multi-Tenant Application Service",
          type: "Service",
          description: `Handles ${title} domain workflows, RBAC enforcement, and ${dbSummary} persistence.`,
          technologies: ["Node.js", "TypeScript", "Prisma ORM"],
          connectsTo: ["PostgreSQL Primary Store", "Redis Session & Cache Bus"],
        },
        {
          id: "web-db",
          name: "PostgreSQL Primary Store",
          type: "Database",
          description: `ACID relational datastore housing ${dbSummary}.`,
          technologies: ["PostgreSQL 16", "PgBouncer"],
          connectsTo: [],
        },
        {
          id: "web-cache",
          name: "Redis Session & Cache Bus",
          type: "Cache",
          description: "Distributed session store, rate limiter, and webhook job queue.",
          technologies: ["Redis 7.2", "Upstash"],
          connectsTo: [],
        },
      ];
  }
}

export function buildDomainWorkflowGraph(
  title: string,
  caps: DomainCapabilities,
  entities: StructuredEntity[]
): { diagramMermaid: string; workflows: CompleteBlueprint["workflows"]["workflows"]; errorRecoveryPaths: string[] } {
  const primaryTable = entities[0]?.name || "records";
  const secondaryTable = entities[1]?.name || "events";
  let graph: StructuredWorkflowGraph;
  let workflows: CompleteBlueprint["workflows"]["workflows"];
  let errorRecoveryPaths: string[];

  switch (caps.domainKey) {
    case "agriculture":
      graph = {
        nodes: [
          { id: "N1", label: "Field Node / Drone Telemetry", kind: "start" },
          { id: "N2", label: "MQTT Broker Auth & Parse", kind: "process" },
          { id: "N3", label: `Store in ${secondaryTable}`, kind: "store" },
          { id: "N4", label: caps.hasIrrigation ? "Moisture < Crop Threshold?" : "NDVI Stress Detected?", kind: "decision" },
          { id: "N5", label: caps.hasIrrigation ? "Open Solenoid Valve & Log" : "Generate Prescription Map", kind: "process" },
          { id: "N6", label: "Update Agronomy Dashboard", kind: "end" },
        ],
        edges: [
          { from: "N1", to: "N2" },
          { from: "N2", to: "N3" },
          { from: "N3", to: "N4" },
          { from: "N4", to: "N5", label: "Yes" },
          { from: "N4", to: "N6", label: "Optimal" },
          { from: "N5", to: "N6" },
        ],
      };
      workflows = [
        {
          id: "AG-WF-01",
          title: caps.hasIrrigation ? "Autonomous Soil Moisture & Valve Actuation Loop" : "Drone NDVI Crop Stress Pipeline",
          description: `End-to-end agronomy telemetry and field response workflow for ${title}.`,
          steps: [
            "Field sensors publish soil moisture and temperature packets over MQTTS",
            `Ingestion service validates payload and writes to ${secondaryTable}`,
            `Agronomy engine compares reading against ${primaryTable} crop threshold`,
            caps.hasIrrigation ? "Dispatches valve OPEN command with safety max-duration timer" : "Computes NDVI stress zones and notifies agronomist",
          ],
        },
        {
          id: "AG-WF-02",
          title: "Offline Solar Node Buffering & Weather Override",
          description: "Prevents over-watering during rainfall or cellular backhaul outages.",
          steps: [
            "Node buffers up to 48 hours of readings in SPIFFS flash during outage",
            "Weather service checks 6-hour rain probability before irrigation trigger",
            "Missed telemetry backfills in batch order once MQTT reconnects",
          ],
        },
      ];
      errorRecoveryPaths = [
        "Solenoid valve stuck-open fault: Flow meter mismatch triggers emergency master shutoff and farmer SMS alert.",
        "Cellular/LoRa link loss: Edge node falls back to local hysteresis moisture schedule.",
      ];
      break;

    case "healthcare":
      graph = {
        nodes: [
          { id: "H1", label: caps.hasECGOrVitals ? "12-Lead ECG Stream" : "Patient Intake Submission", kind: "start" },
          { id: "H2", label: "Zero-Trust PHI Tokenization", kind: "process" },
          { id: "H3", label: `Persist to ${secondaryTable}`, kind: "store" },
          { id: "H4", label: caps.hasECGOrVitals ? "Arrhythmia Confidence > 0.85?" : "High-Acuity Triage Flag?", kind: "decision" },
          { id: "H5", label: "Page On-Call Clinician (HL7)", kind: "process" },
          { id: "H6", label: "Commit HIPAA Audit & Chart", kind: "end" },
        ],
        edges: [
          { from: "H1", to: "H2" },
          { from: "H2", to: "H3" },
          { from: "H3", to: "H4" },
          { from: "H4", to: "H5", label: "Alert" },
          { from: "H4", to: "H6", label: "Normal" },
          { from: "H5", to: "H6" },
        ],
      };
      workflows = [
        {
          id: "HC-WF-01",
          title: caps.hasECGOrVitals ? "Sub-Second Cardiac Telemetry & Triage Pipeline" : "HIPAA Clinical Intake & Triage Workflow",
          description: `Privacy-preserving clinical processing pipeline for ${title}.`,
          steps: [
            "Zero-Trust gateway authenticates device/clinician and strips direct PHI identifiers",
            `Encrypted record stored in ${secondaryTable} linked to ${primaryTable}`,
            "Clinical inference engine scores acuity/arrhythmia risk",
            "High-acuity findings push immediate alert to clinical_alerts and clinician pager",
          ],
        },
        {
          id: "HC-WF-02",
          title: "Clinician Review & Audit Sign-Off",
          description: "Ensures human-in-the-loop verification for every automated clinical alert.",
          steps: [
            "Attending clinician inspects waveform/chart in encrypted portal",
            "Clinician marks alert acknowledged or overrides classification",
            "Immutable HIPAA audit entry records timestamp and clinician ID",
          ],
        },
      ];
      errorRecoveryPaths = [
        "Inference worker timeout (>200ms): Raw telemetry routes directly to rule-based threshold fallback and flags manual review.",
        "Pager webhook failure: Escalates automatically to secondary on-call SMS/voice gateway.",
      ];
      break;

    case "fintech":
      graph = {
        nodes: [
          { id: "F1", label: "Payment / Transfer Request", kind: "start" },
          { id: "F2", label: "Idempotency & HMAC Check", kind: "process" },
          { id: "F3", label: "Real-Time Fraud Risk Scorer", kind: "decision" },
          { id: "F4", label: `Post Double-Entry to ${secondaryTable}`, kind: "store" },
          { id: "F5", label: "Hold & Step-Up 2FA / AML Review", kind: "process" },
          { id: "F6", label: "Dispatch Settlement Webhook", kind: "end" },
        ],
        edges: [
          { from: "F1", to: "F2" },
          { from: "F2", to: "F3" },
          { from: "F3", to: "F4", label: "Low Risk" },
          { from: "F3", to: "F5", label: "High Risk" },
          { from: "F4", to: "F6" },
          { from: "F5", to: "F6" },
        ],
      };
      workflows = [
        {
          id: "FT-WF-01",
          title: "Idempotent Ledger Settlement & Fraud Scoring",
          description: `ACID payment execution and real-time risk gating for ${title}.`,
          steps: [
            "Gateway verifies HMAC signature and Redis idempotency lock",
            "Fraud scorer checks velocity counters and ML anomaly features in <25ms",
            `Approved transfers commit serializable debit/credit rows in ${secondaryTable}`,
            "Signed webhook notifies downstream merchant/treasury systems",
          ],
        },
        {
          id: "FT-WF-02",
          title: "AML Hold & Compliance Escalation",
          description: "Handles flagged high-risk transactions without losing ledger integrity.",
          steps: [
            "Flagged transfer places funds in temporary hold without debiting settlement pool",
            "Compliance analyst reviews risk_score factors in workbench",
            "Release or reverse decision executes compensational ledger entry",
          ],
        },
      ];
      errorRecoveryPaths = [
        "Duplicate client retry: Idempotency key returns cached original settlement response without double-charging.",
        "Serialization conflict in PostgreSQL: Automatic bounded retry (max 3 attempts with jitter).",
      ];
      break;

    case "ai_ml":
      graph = {
        nodes: [
          { id: "A1", label: caps.hasDocumentIntel ? "Upload Document / PDF" : "Submit Inference Batch", kind: "start" },
          { id: "A2", label: "Chunk, Tokenize & Embed", kind: "process" },
          { id: "A3", label: `Index in pgvector (${primaryTable})`, kind: "store" },
          { id: "A4", label: "Confidence & Guardrail Check", kind: "decision" },
          { id: "A5", label: "Human Review Queue", kind: "process" },
          { id: "A6", label: "Return Grounded Prediction", kind: "end" },
        ],
        edges: [
          { from: "A1", to: "A2" },
          { from: "A2", to: "A3" },
          { from: "A3", to: "A4" },
          { from: "A4", to: "A6", label: "Pass" },
          { from: "A4", to: "A5", label: "Low Confidence" },
          { from: "A5", to: "A6" },
        ],
      };
      workflows = [
        {
          id: "AI-WF-01",
          title: caps.hasDocumentIntel ? "Document Ingestion, Embedding & Extraction Pipeline" : "Model Training, Evaluation & Serving Pipeline",
          description: `End-to-end AI orchestration for ${title}.`,
          steps: [
            "Gateway validates payload and enqueues job onto Redis queue",
            "Worker extracts text/features and generates vector embeddings",
            `Inference job executes and logs latency/outputs to ${secondaryTable}`,
            "Evaluation monitor tracks F1 score and PSI drift against baseline",
          ],
        },
        {
          id: "AI-WF-02",
          title: "Model Drift Detection & Canary Rollback",
          description: "Protects production accuracy when input distributions shift.",
          steps: [
            "Scheduled evaluator computes PSI on recent inference_jobs",
            "If drift exceeds threshold, alert notifies ML Ops team",
            "Gateway routes traffic back to previous validated model tag",
          ],
        },
      ];
      errorRecoveryPaths = [
        "GPU worker OOM: Job splits batch size in half and retries on fallback CPU/ONNX runtime.",
        "Vector query timeout: Falls back to keyword/BM25 index lookup.",
      ];
      break;

    case "iot":
      graph = {
        nodes: [
          { id: "I1", label: "Edge Sensor Packet (MQTTS)", kind: "start" },
          { id: "I2", label: "X.509 Device Auth & Decode", kind: "process" },
          { id: "I3", label: `Write ${secondaryTable}`, kind: "store" },
          { id: "I4", label: "Vibration / Health Anomaly?", kind: "decision" },
          { id: "I5", label: "Create Maintenance Work Order", kind: "process" },
          { id: "I6", label: "Update Device Shadow (Redis)", kind: "end" },
        ],
        edges: [
          { from: "I1", to: "I2" },
          { from: "I2", to: "I3" },
          { from: "I3", to: "I4" },
          { from: "I4", to: "I5", label: "Fault" },
          { from: "I4", to: "I6", label: "Healthy" },
          { from: "I5", to: "I6" },
        ],
      };
      workflows = [
        {
          id: "IOT-WF-01",
          title: "Edge-to-Cloud Telemetry & Anomaly Detection",
          description: `Real-time equipment & sensor monitoring workflow for ${title}.`,
          steps: [
            "Edge microcontroller signs packet and publishes to MQTTS broker",
            `Stream processor decodes payload and writes to ${secondaryTable}`,
            "Threshold/anomaly detector evaluates vibration, thermal, and heartbeat metrics",
            "Redis device shadow updates for live dashboard consumption",
          ],
        },
        {
          id: "IOT-WF-02",
          title: "Staged Firmware OTA & Rollback",
          description: "Zero-brick firmware rollout across field devices.",
          steps: [
            "Firmware binary signed with Ed25519 and pushed to 5% canary devices",
            "Device verifies SHA-256 checksum and boots new partition",
            "Watchdog rolls back automatically if heartbeat fails within 60s",
          ],
        },
      ];
      errorRecoveryPaths = [
        "Broker backpressure spike: Processor batches telemetry writes in 500-row COPY inserts.",
        "Device offline > 3 heartbeat intervals: Marks device FAULT in Redis shadow and notifies operator.",
      ];
      break;

    default:
      graph = {
        nodes: [
          { id: "W1", label: "Authenticated Client Request", kind: "start" },
          { id: "W2", label: "JWT & Tenant RBAC Check", kind: "decision" },
          { id: "W3", label: `Mutate ${primaryTable}`, kind: "store" },
          { id: "W4", label: "Invalidate Redis Cache", kind: "process" },
          { id: "W5", label: "Append activity_audit_logs", kind: "store" },
          { id: "W6", label: "Return 200 / 201 JSON", kind: "end" },
        ],
        edges: [
          { from: "W1", to: "W2" },
          { from: "W2", to: "W3", label: "Authorized" },
          { from: "W3", to: "W4" },
          { from: "W4", to: "W5" },
          { from: "W5", to: "W6" },
        ],
      };
      workflows = [
        {
          id: "WEB-WF-01",
          title: `Tenant-Isolated Request & Audit Workflow for ${title}`,
          description: "Standard authenticated workspace mutation and cache coherence flow.",
          steps: [
            "Client submits Zod-validated payload with Bearer JWT",
            "Middleware verifies tenant workspace membership and RBAC permissions",
            `Service commits transaction to ${primaryTable} and records audit log`,
            "Redis cache invalidates and returns updated JSON state",
          ],
        },
        {
          id: "WEB-WF-02",
          title: "Background Webhook & Export Processing",
          description: "Offloads heavy report generation and third-party webhook retries.",
          steps: [
            "Request enqueues background job in Redis",
            "Worker executes task with exponential backoff",
            "User receives completion status notification",
          ],
        },
      ];
      errorRecoveryPaths = [
        "Database pool saturation: PgBouncer queues burst connections and returns 503 Retry-After on overflow.",
        "Webhook delivery timeout: Moves payload to dead-letter queue for 5 retries.",
      ];
  }

  return {
    diagramMermaid: buildWorkflowMermaid(graph),
    workflows,
    errorRecoveryPaths,
  };
}

export function buildDomainFeasibilityAndCost(
  title: string,
  domain: string,
  caps: DomainCapabilities,
  timelineWeeks: number
): {
  feasibility: CompleteBlueprint["feasibility"];
  costEstimation: CompleteBlueprint["costEstimation"];
  assumptions: string[];
} {
  const isRegulated = caps.domainKey === "healthcare" || caps.domainKey === "fintech";
  const isHardware = caps.domainKey === "agriculture" || caps.domainKey === "iot";
  const isAiCompute = caps.domainKey === "ai_ml" || caps.hasECGOrVitals || caps.hasFraudDetection;

  const techScore = isAiCompute ? 86 : isHardware ? 84 : 93;
  const finScore = isHardware ? 79 : isAiCompute ? 82 : 89;
  const opsScore = isRegulated ? 81 : 88;
  const overallScore = Math.round((techScore + finScore + opsScore) / 3);

  const risksByDomain: Record<DomainCapabilities["domainKey"], CompleteBlueprint["feasibility"]["majorRisks"]> = {
    agriculture: [
      {
        risk: "Field sensor calibration drift & solar battery brownouts during monsoon/cloudy weeks",
        severity: "High",
        mitigation: "Use LiFePO4 battery sizing for 7-day autonomy, conformal-coated PCBs, and automated sensor plausibility checks.",
      },
      {
        risk: "Intermittent cellular/LoRaWAN backhaul across remote agricultural plots",
        severity: "Medium",
        mitigation: "Buffer telemetry in SPIFFS flash on edge nodes and batch-sync over MQTT QoS 1 upon reconnect.",
      },
    ],
    healthcare: [
      {
        risk: "HIPAA / GDPR PHI exposure or unauthorized clinical data access",
        severity: "High",
        mitigation: "Enforce Zero-Trust mTLS, pgcrypto row-level encryption, pseudonymized MRNs, and immutable audit logs.",
      },
      {
        risk: "False-negative clinical alerts or model inference latency exceeding 200ms",
        severity: "High",
        mitigation: "Run quantized ONNX edge/API inference with deterministic threshold guardrails and human clinician sign-off.",
      },
    ],
    fintech: [
      {
        risk: "Double-spend race conditions or duplicate webhook settlement retries",
        severity: "High",
        mitigation: "Enforce Redis idempotency locks and PostgreSQL SERIALIZABLE double-entry ledger transactions.",
      },
      {
        risk: "PCI-DSS / AML compliance overhead and false-positive fraud blocks",
        severity: "Medium",
        mitigation: "Tokenize card/bank instruments at gateway and route borderline risk scores to step-up 2FA instead of hard-blocking.",
      },
    ],
    ai_ml: [
      {
        risk: "Model hallucination, low extraction accuracy, or production data drift",
        severity: "High",
        mitigation: "Track PSI drift and macro-F1 in model_evaluations, enforce citation grounding, and support canary rollback.",
      },
      {
        risk: "GPU inference memory spikes and LLM/embedding token cost overruns",
        severity: "Medium",
        mitigation: "Batch document embeddings via Redis queues, cache hot semantic queries, and enforce per-tenant token quotas.",
      },
    ],
    iot: [
      {
        risk: "Bricking remote devices during over-the-air (OTA) firmware updates",
        severity: "High",
        mitigation: "Use dual-partition A/B OTA with Ed25519 signature verification and automatic 60-second watchdog rollback.",
      },
      {
        risk: "MQTT broker backpressure during fleet-wide reconnect storms",
        severity: "Medium",
        mitigation: "Apply exponential jittered reconnects on firmware and batch COPY inserts in the stream processor.",
      },
    ],
    web_cloud: [
      {
        risk: "Cross-tenant data leakage in shared PostgreSQL tables",
        severity: "High",
        mitigation: "Enforce tenant workspace_id scoping in Prisma middleware and PostgreSQL Row-Level Security (RLS).",
      },
      {
        risk: "Burst traffic saturating database connection pools",
        severity: "Medium",
        mitigation: "Use PgBouncer connection pooling, Redis read caching, and horizontal stateless app scaling.",
      },
    ],
  };

  const infraByDomain: Record<DomainCapabilities["domainKey"], { items: CompleteBlueprint["costEstimation"]["infrastructureCostMonthly"]; total: string }> = {
    agriculture: {
      items: [
        { service: "TimescaleDB Cloud / Managed PostgreSQL", estimatedCostUsd: "$30 - $55", tier: "Time-series hypertables (50GB)" },
        { service: "EMQX Serverless / Managed MQTT Broker", estimatedCostUsd: "$15 - $35", tier: "Up to 1,000 concurrent field nodes" },
        { service: "Field Hardware BOM (ESP32 + Soil Sensors + Valves)", estimatedCostUsd: "$45 - $85 / node (CapEx)", tier: "One-time hardware per zone" },
        { service: "Cloud App Hosting & Weather API", estimatedCostUsd: "$20 - $35", tier: "Next.js + Worker Node" },
      ],
      total: "$65 - $125 / month (+ ~$45-$85/node hardware)",
    },
    healthcare: {
      items: [
        { service: "HIPAA BAA Encrypted PostgreSQL", estimatedCostUsd: "$75 - $150", tier: "Private VPC + KMS encryption + Backups" },
        { service: "Clinical Inference & API Compute", estimatedCostUsd: "$45 - $95", tier: "2x Isolated Containers (mTLS)" },
        { service: "Redis Streams Paging Bus", estimatedCostUsd: "$15 - $30", tier: "Private VPC Redis" },
        { service: "Immutable Audit Log Archive (S3 Object Lock)", estimatedCostUsd: "$10 - $25", tier: "WORM compliance retention" },
      ],
      total: "$145 - $300 / month",
    },
    fintech: {
      items: [
        { service: "Multi-AZ Serializable PostgreSQL", estimatedCostUsd: "$80 - $160", tier: "Primary + Sync Standby + PITR" },
        { service: "Fraud Scoring Inference Service", estimatedCostUsd: "$40 - $90", tier: "Low-latency <25ms containers" },
        { service: "Redis Cluster (Idempotency & Velocity)", estimatedCostUsd: "$20 - $45", tier: "High-availability replication" },
        { service: "KMS / HSM Key Management & Audit S3", estimatedCostUsd: "$15 - $35", tier: "PCI-DSS key rotation" },
      ],
      total: "$155 - $330 / month",
    },
    ai_ml: {
      items: [
        { service: "GPU Inference / Embedding Compute", estimatedCostUsd: "$90 - $240", tier: "1x L4 / T4 GPU or vLLM endpoint" },
        { service: "PostgreSQL + pgvector Store", estimatedCostUsd: "$35 - $75", tier: "HNSW vector index (16GB RAM)" },
        { service: "Redis Queue & Semantic Cache", estimatedCostUsd: "$15 - $30", tier: "BullMQ / Celery broker" },
        { service: "S3 Document & Checkpoint Storage", estimatedCostUsd: "$10 - $30", tier: "Standard + Glacier lifecycle" },
      ],
      total: "$150 - $375 / month",
    },
    iot: {
      items: [
        { service: "Managed MQTT Broker (EMQX / HiveMQ)", estimatedCostUsd: "$25 - $60", tier: "mTLS X.509 fleet ingestion" },
        { service: "TimescaleDB Telemetry Store", estimatedCostUsd: "$35 - $70", tier: "Compressed time-series chunks" },
        { service: "Redis Device Shadow & Heartbeat Cache", estimatedCostUsd: "$15 - $25", tier: "In-memory TTL state" },
        { service: "Edge BOM (MCU + Sensors + Enclosure)", estimatedCostUsd: "$35 - $75 / unit (CapEx)", tier: "One-time per monitored asset" },
      ],
      total: "$75 - $155 / month (+ ~$35-$75/unit hardware)",
    },
    web_cloud: {
      items: [
        { service: "Managed PostgreSQL (Supabase / RDS)", estimatedCostUsd: "$25 - $50", tier: "2 vCPU, 4GB RAM, Automated Backups" },
        { service: "Application Hosting (Vercel / ECS)", estimatedCostUsd: "$20 - $45", tier: "Edge CDN + Serverless/Container runtime" },
        { service: "Redis Cache & Session Store", estimatedCostUsd: "$10 - $20", tier: "Upstash / ElastiCache" },
        { service: "Object Storage & Transactional Email", estimatedCostUsd: "$5 - $15", tier: "Pay-as-you-go" },
      ],
      total: "$60 - $130 / month",
    },
  };

  const teamByDomain: Record<DomainCapabilities["domainKey"], CompleteBlueprint["costEstimation"]["teamRequirements"]> = {
    agriculture: [
      { role: "Embedded Firmware & IoT Engineer", count: 1, responsibilities: "ESP32/LoRaWAN sensor drivers, solar power budgeting, and valve safety logic" },
      { role: "Full-Stack Cloud & Telemetry Engineer", count: 1, responsibilities: "MQTT ingestion, TimescaleDB hypertables, and agronomy dashboard" },
    ],
    healthcare: [
      { role: "Healthcare Backend & Security Engineer", count: 1, responsibilities: "Zero-Trust gateway, HIPAA audit logging, and HL7 FHIR integration" },
      { role: "Clinical ML / Frontend Engineer", count: 1, responsibilities: "Inference pipeline, waveform/chart UI, and clinician alert workflows" },
    ],
    fintech: [
      { role: "Distributed Systems / Ledger Engineer", count: 1, responsibilities: "Idempotent payment gateway, double-entry ledger, and webhook reliability" },
      { role: "Risk ML & Frontend Engineer", count: 1, responsibilities: "Fraud scoring engine, compliance workbench, and treasury dashboards" },
    ],
    ai_ml: [
      { role: "ML Systems & Pipeline Engineer", count: 1, responsibilities: "Document chunking/training, vector indexing, and model evaluation" },
      { role: "Full-Stack Product Engineer", count: 1, responsibilities: "Streaming Next.js UI, async job queues, and citation/benchmark views" },
    ],
    iot: [
      { role: "Embedded & OTA Firmware Engineer", count: 1, responsibilities: "Sensor acquisition, MQTTS X.509 auth, and A/B OTA rollback" },
      { role: "Cloud Stream & Dashboard Engineer", count: 1, responsibilities: "TimescaleDB ingestion, anomaly rules, and device shadow UI" },
    ],
    web_cloud: [
      { role: "Full-Stack TypeScript Engineer", count: 1, responsibilities: "Next.js App Router, Prisma schema, RBAC, and REST APIs" },
      { role: "DevOps & QA Engineer (Part-Time)", count: 1, responsibilities: "CI/CD, Docker packaging, and integration testing" },
    ],
  };

  const assumptions = [
    `Baseline sizing assumes MVP-to-production launch for "${title}" (${domain}) over ${timelineWeeks} weeks.`,
    isHardware
      ? "Cloud estimates exclude per-unit field hardware CapEx, cellular SIM data plans, and physical weatherproof installation."
      : isRegulated
      ? "Cloud estimates include isolated VPC/encryption tiers; legal compliance certification audits (HIPAA/PCI) are budgeted separately."
      : isAiCompute
      ? "Compute estimates assume moderate batch/streaming traffic; high-volume GPU autoscaling scales linearly with token/frame volume."
      : "Cloud estimates assume up to 10,000 monthly active users with standard managed PostgreSQL and Redis tiers.",
  ];

  return {
    feasibility: {
      overallScore,
      technicalFeasibility: {
        score: techScore,
        rationale: `Architecture for ${title} uses production-proven ${domain} components with bounded latency and clear failure isolation.`,
      },
      financialFeasibility: {
        score: finScore,
        rationale: `Estimated baseline infrastructure is ${infraByDomain[caps.domainKey].total}, scaling proportionally with active ${domain} volume.`,
      },
      operationalFeasibility: {
        score: opsScore,
        rationale: `Clear service boundaries and automated observability allow a focused 2-person ${domain} engineering team to operate reliably.`,
      },
      majorRisks: risksByDomain[caps.domainKey],
    },
    costEstimation: {
      estimatedDevWeeks: timelineWeeks,
      teamRequirements: teamByDomain[caps.domainKey],
      infrastructureCostMonthly: infraByDomain[caps.domainKey].items,
      totalEstimatedMonthlyCloud: infraByDomain[caps.domainKey].total,
    },
    assumptions,
  };
}

export function buildDomainRoadmap(
  title: string,
  caps: DomainCapabilities,
  entities: StructuredEntity[],
  endpoints: CompleteBlueprint["apiSpecs"]["endpoints"],
  timelineWeeks: number
): CompleteBlueprint["roadmap"] {
  const p1 = Math.max(2, Math.round(timelineWeeks * 0.25));
  const p2 = Math.max(3, Math.round(timelineWeeks * 0.35));
  const p3 = Math.max(2, Math.round(timelineWeeks * 0.25));
  const p4 = Math.max(1, timelineWeeks - (p1 + p2 + p3));

  const entityList = entities.map((e) => e.name).join(", ");
  const primaryPath = endpoints[1]?.path || "/api/v1/records";
  const secondaryPath = endpoints[2]?.path || "/api/v1/events";

  const domainSpecificTask: Record<DomainCapabilities["domainKey"], string[]> = {
    agriculture: [
      "Implement ESP32/LoRaWAN sensor calibration and MQTTS payload signing",
      "Build evapotranspiration & crop moisture threshold evaluator with rain-delay override",
    ],
    healthcare: [
      "Configure Zero-Trust mTLS gateway, PHI pseudonymization, and HIPAA audit logging",
      "Integrate clinical triage / arrhythmia scoring worker with <200ms latency SLA",
    ],
    fintech: [
      "Implement Redis idempotency locks and SERIALIZABLE double-entry ledger transactions",
      "Deploy real-time fraud risk scoring and step-up AML hold workflows",
    ],
    ai_ml: [
      "Build document/dataset ingestion chunker, pgvector HNSW index, and embedding worker",
      "Implement evaluation harness tracking macro-F1, latency, and PSI drift",
    ],
    iot: [
      "Implement X.509 device provisioning, MQTTS broker ingestion, and Redis device shadow",
      "Build Ed25519-signed A/B OTA rollout controller with 60s watchdog rollback",
    ],
    web_cloud: [
      "Implement multi-tenant RBAC middleware, JWT rotation, and Prisma workspace scoping",
      "Build responsive Next.js dashboard, Redis cache invalidation, and webhook dispatcher",
    ],
  };

  return {
    totalWeeks: timelineWeeks,
    phases: [
      {
        phase: 1,
        name: `Core Schema (${entities[0]?.name}) & Security Foundation`,
        durationWeeks: p1,
        milestones: [`PostgreSQL tables (${entityList}) migrated`, "Authentication & Zero-Trust/RBAC boundary verified"],
        tasks: [
          `Provision datastore and migrate ${entityList} with foreign-key & time-series indexes`,
          "Implement authentication, role-based access control, and Zod payload contracts",
          "Set up containerized local environment and automated schema validation",
        ],
        deliverables: ["Migrated database schema", "Auth & RBAC middleware", "Local dev compose"],
      },
      {
        phase: 2,
        name: `${title} Domain Engine & APIs (${primaryPath})`,
        durationWeeks: p2,
        milestones: [`Endpoints ${primaryPath} and ${secondaryPath} operational`, "Primary domain pipeline end-to-end"],
        tasks: [
          `Implement REST/stream handlers for ${primaryPath} and ${secondaryPath}`,
          ...domainSpecificTask[caps.domainKey],
          "Connect frontend operational console to live backend endpoints",
        ],
        deliverables: ["Domain API endpoints", "Core processing engine", "Operational dashboard"],
      },
      {
        phase: 3,
        name: "Reliability, Load Testing & Compliance Verification",
        durationWeeks: p3,
        milestones: ["Integration & failure-recovery tests passing", "Security & latency benchmarks verified"],
        tasks: [
          "Write end-to-end integration tests covering failure recovery and edge cases",
          "Benchmark database query plans and verify index usage under burst load",
          "Audit secrets management, TLS/encryption at rest, and rate limiting",
        ],
        deliverables: ["Automated test suite", "Load & latency report", "Security checklist"],
      },
      {
        phase: 4,
        name: "Staging Rollout, Observability & Production Launch",
        durationWeeks: Math.max(1, p4),
        milestones: ["CI/CD pipeline green", "Production monitoring & alerting active"],
        tasks: [
          "Configure CI/CD build, test, and zero-downtime deployment pipeline",
          "Enable structured logging, metrics dashboards, and threshold paging",
          "Execute staging smoke tests and promote production release",
        ],
        deliverables: ["Production deployment", "Observability alerts", "Operator runbook"],
      },
    ],
  };
}

export function buildDomainCodeScaffold(
  title: string,
  domain: string,
  caps: DomainCapabilities,
  entities: StructuredEntity[],
  endpoints: CompleteBlueprint["apiSpecs"]["endpoints"],
  profile: { schemaName: string; metricKey: string; primaryTable: string; secondaryTable: string; starterApiFile: string }
): CompleteBlueprint["codeScaffold"] {
  const prismaModels = entities
    .map((e) => {
      const modelName = e.name
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("");
      const fields = e.fields
        .map((f) => {
          const pType =
            f.erType === "int" || f.erType === "bigint"
              ? "Int"
              : f.erType === "float"
              ? "Float"
              : f.erType === "boolean"
              ? "Boolean"
              : "String";
          const attr = f.isPrimary ? " @id @default(uuid())" : "";
          return `  ${f.name} ${pType}${attr}`;
        })
        .join("\n");
      return `model ${modelName} {\n${fields}\n  createdAt DateTime @default(now())\n}`;
    })
    .join("\n\n");

  let domainWorkerFile: { path: string; purpose: string; content: string };
  if (caps.domainKey === "agriculture" || caps.domainKey === "iot") {
    domainWorkerFile = {
      path: "firmware/edge_mqtt_node.cpp",
      purpose: "ESP32 edge sensor acquisition & MQTTS telemetry publisher.",
      content: `#include <WiFi.h>
#include <PubSubClient.h>

const char* MQTT_TOPIC = "devices/${caps.slug}/telemetry";

void publishReading(PubSubClient& client, const char* deviceId, float value) {
  char payload[160];
  snprintf(payload, sizeof(payload),
    "{\\"entityId\\":\\"%s\\",\\"metricKey\\":\\"${profile.metricKey}\\",\\"value\\":%.2f}",
    deviceId, value);
  client.publish(MQTT_TOPIC, payload, true);
}
`,
    };
  } else if (caps.domainKey === "ai_ml" || (caps.domainKey === "healthcare" && caps.hasECGOrVitals)) {
    domainWorkerFile = {
      path: "ml_service/inference_worker.py",
      purpose: `FastAPI inference worker for ${title} (${domain}).`,
      content: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="${title} Inference Service")

class InferenceRequest(BaseModel):
    entity_id: str
    features: list[float]

@app.post("/predict")
def predict(req: InferenceRequest):
    score = round(sum(req.features) / max(len(req.features), 1), 4)
    return {"entity_id": req.entity_id, "metric": "${profile.metricKey}", "score": score, "status": "ok"}
`,
    };
  } else if (caps.domainKey === "fintech") {
    domainWorkerFile = {
      path: "src/lib/fraudScorer.ts",
      purpose: "Deterministic + velocity-based transaction fraud risk gate.",
      content: `export interface TransferRiskInput {
  accountId: string;
  amountMinorUnits: number;
  recentTxCount5m: number;
}

export function evaluateTransferRisk(input: TransferRiskInput): { decision: "APPROVE" | "CHALLENGE" | "BLOCK"; riskScore: number } {
  const velocityFactor = Math.min(input.recentTxCount5m / 10, 0.6);
  const amountFactor = input.amountMinorUnits > 500_000 ? 0.35 : 0.05;
  const riskScore = Number(Math.min(1, velocityFactor + amountFactor).toFixed(2));
  if (riskScore >= 0.8) return { decision: "BLOCK", riskScore };
  if (riskScore >= 0.45) return { decision: "CHALLENGE", riskScore };
  return { decision: "APPROVE", riskScore };
}
`,
    };
  } else if (caps.domainKey === "healthcare") {
    domainWorkerFile = {
      path: "src/lib/hipaaAudit.ts",
      purpose: "HIPAA-compliant PHI access audit logger.",
      content: `export interface ClinicalAuditEvent {
  actorId: string;
  patientId: string;
  action: "READ_CHART" | "WRITE_ENCOUNTER" | "ACK_ALERT";
  timestampIso: string;
}

export function createAuditEntry(actorId: string, patientId: string, action: ClinicalAuditEvent["action"]): ClinicalAuditEvent {
  return { actorId, patientId, action, timestampIso: new Date().toISOString() };
}
`,
    };
  } else {
    domainWorkerFile = {
      path: "src/lib/tenantGuard.ts",
      purpose: "Multi-tenant RBAC & workspace isolation guard.",
      content: `export function assertTenantAccess(userWorkspaceId: string, targetWorkspaceId: string, role: string): void {
  if (userWorkspaceId !== targetWorkspaceId) {
    throw new Error("403 Forbidden: Cross-tenant workspace access denied");
  }
  if (!["ADMIN", "MEMBER", "OPERATOR"].includes(role)) {
    throw new Error("403 Forbidden: Insufficient role permissions");
  }
}
`,
    };
  }

  const extraPath = domainWorkerFile.path;
  const secondaryRoutePath = endpoints[1]?.path || "/api/records";

  return {
    fileTree: `${caps.slug}/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/api/
│   │   ├── ${secondaryRoutePath.replace(/^\//, "")}/route.ts
│   │   └── ${profile.starterApiFile.replace("src/app/api/", "")}
│   └── lib/
│       └── validation.ts
├── ${extraPath}
├── package.json
└── README.md`,
    starterFiles: [
      {
        path: "prisma/schema.prisma",
        purpose: `Database models matching ${entities.map((e) => e.name).join(", ")}.`,
        content: `datasource db {\n  provider = "postgresql"\n  url      = env("DATABASE_URL")\n}\n\ngenerator client {\n  provider = "prisma-client-js"\n}\n\n${prismaModels}\n`,
      },
      {
        path: "src/lib/validation.ts",
        purpose: `Zod input schemas for ${title} (${domain}) API contracts.`,
        content: `import { z } from 'zod';

export const ${profile.schemaName} = z.object({
  entityId: z.string().uuid(),
  metricKey: z.string().min(1).max(100).default('${profile.metricKey}'),
  value: z.number(),
  payload: z.record(z.any()).optional().default({}),
  recordedAt: z.string().datetime().optional()
});

export type ${profile.schemaName}Input = z.infer<typeof ${profile.schemaName}>;
`,
      },
      {
        path: profile.starterApiFile,
        purpose: `API route handler persisting to ${profile.secondaryTable} with Zod validation.`,
        content: `import { NextRequest, NextResponse } from 'next/server';
import { ${profile.schemaName} } from '@/lib/validation';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = ${profile.schemaName}.parse(json);

    const record = await (prisma as any).${profile.secondaryTable}.create({
      data: {
        entityId: parsed.entityId,
        metricKey: parsed.metricKey,
        numericValue: parsed.value,
      }
    });

    return NextResponse.json({ success: true, id: record.id }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Validation failed' }, { status: 400 });
  }
}
`,
      },
      domainWorkerFile,
      {
        path: "package.json",
        purpose: `Dependencies and scripts tailored to ${title}.`,
        content: JSON.stringify(
          {
            name: caps.slug,
            version: "1.0.0",
            private: true,
            scripts: {
              dev: "next dev",
              build: "next build",
              "prisma:push": "prisma db push",
            },
            dependencies: {
              next: "^15.2.0",
              react: "^19.0.0",
              "@prisma/client": "^6.4.1",
              zod: "^3.24.2",
              ...(caps.domainKey === "agriculture" || caps.domainKey === "iot" ? { mqtt: "^5.10.0" } : {}),
            },
          },
          null,
          2
        ),
      },
    ],
    setupCommands: [
      "npm install",
      "cp .env.example .env",
      "npx prisma db push",
      "npm run dev",
    ],
  };
}
