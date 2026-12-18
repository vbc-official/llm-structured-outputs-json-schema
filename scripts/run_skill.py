#!/usr/bin/env python3
"""Python runner and input validator for llm-structured-outputs-json-schema."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
