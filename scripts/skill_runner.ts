import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "177",
  "slug": "llm-structured-outputs-json-schema",
  "title": "Reliable Structured JSON Extraction with Strict Schema Validation",
  "description": "Implements deterministic structured JSON extraction from LLMs using strict JSON Schema constraints, constrained decoding, semantic validators, and bounded retry repair loops.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Target Output Schema",
      "detail": "Pydantic, Zod, or JSON Schema Draft-07/2020-12 definition with required fields and types."
    },
    {
      "field": "Source Document Corpus",
      "detail": "Representative unstructured inputs including noisy, partial, and multi-language samples."
    },
    {
      "field": "Nullability & Unknown Policy",
      "detail": "Rules for missing values (null vs. omitted vs. explicit 'unknown' enum)."
    },
    {
      "field": "Model Provider Capabilities",
      "detail": "Whether the endpoint supports strict `response_format` / tool-schema constrained decoding."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Design a Model-Friendly Strict Schema",
      "actions": [
        "Set `additionalProperties: false` on every object and list all properties in `required` (using union with `null` for optional values).",
        "Replace open-ended string fields with explicit `enum` arrays wherever the domain has a finite set of categories."
      ]
    },
    {
      "stepTitle": "Order Fields for Causal Reasoning",
      "actions": [
        "Place an optional short `reasoning` or `evidence_quote` field before final classification or numeric fields so autoregressive decoding grounds the answer first.",
        "Avoid deeply nested recursive schemas that exceed provider nesting or union-count limits."
      ]
    },
    {
      "stepTitle": "Enable Constrained Decoding or Tool-Call Binding",
      "actions": [
        "Configure the provider's strict structured output parameter (`strict: true`) or bind a single required extraction tool.",
        "Set temperature to `0` (or `<= 0.1`) for deterministic extraction."
      ]
    },
    {
      "stepTitle": "Run Post-Decode Semantic Validation",
      "actions": [
        "Validate parsed JSON against business rules (for example, `subtotal + tax == total`, valid ISO-8601 dates, non-overlapping intervals).",
        "Check extracted values against source text when grounding is required."
      ]
    },
    {
      "stepTitle": "Implement Bounded Error-Targeted Repair",
      "actions": [
        "If semantic validation fails, trigger at most 1 to 2 repair calls passing only the failing JSON path, error message, and relevant source snippet.",
        "Route persistent failures to a dead-letter queue or human review rather than silently dropping records."
      ]
    }
  ],
  "rules": [
    "Schema Complexity Cap: Keep nesting depth <= 4 levels and total object properties <= 50 per extraction call; split larger documents into multi-pass extractions.",
    "Strict Optionality Pattern: In strict JSON Schema mode, declare optional fields as `\"type\": [\"string\", \"null\"]` and include them in `required`.",
    "Retry Cap: Limit automated schema/semantic repair retries to `max_retries = 2` to bound tail latency and token spend."
  ],
  "pitfalls": [
    "Asking for JSON in prose without `response_format` or tool schemas, leading to markdown fences or conversational preambles.",
    "Forgetting `additionalProperties: false`, which causes strict mode APIs to reject the schema at request time.",
    "Using `null` inconsistently so downstream consumers cannot distinguish 'not mentioned in text' from 'explicitly zero or none'."
  ],
  "checklist": [
    "Strict JSON Schema / Pydantic / Zod contract with `additionalProperties: false`.",
    "Deterministic extraction wrapper with constrained decoding enabled.",
    "Semantic validator covering cross-field invariants and format checks.",
    "Bounded repair handler and dead-letter logging for unrecoverable outputs."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
