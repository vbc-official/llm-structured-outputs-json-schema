# Reliable Structured JSON Extraction with Strict Schema Validation (Trích xuất JSON có cấu trúc ổn định với JSON Schema nghiêm ngặt)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-structured-outputs-json-schema` | **License:** MIT

- **EN:** Implements deterministic structured JSON extraction from LLMs using strict JSON Schema constraints, constrained decoding, semantic validators, and bounded retry repair loops.
- **VI:** **Trích xuất JSON có cấu trúc ổn định với JSON Schema nghiêm ngặt** - Triển khai trích xuất JSON tất định từ LLM bằng ràng buộc JSON Schema chặt chẽ, constrained decoding, bộ kiểm tra ngữ nghĩa và vòng lặp tự sửa có giới hạn.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Reliable Structured JSON Extraction with Strict Schema Validation** (**Trích xuất JSON có cấu trúc ổn định với JSON Schema nghiêm ngặt**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Extracting typed entities, line items, or classification labels from unstructured text into downstream APIs or databases.
- Eliminating JSON parse errors, missing required keys, and hallucinated enum values in production pipelines.
- Migrating fragile regex or markdown-fenced JSON parsing to native structured output modes.

**Sample Prompts (EN / VI):**
- *"Use `llm-structured-outputs-json-schema` to execute Reliable Structured JSON Extraction with Strict Schema Validation for my current project."*
- *"Áp dụng skill `llm-structured-outputs-json-schema` (Trích xuất JSON có cấu trúc ổn định với JSON Schema nghiêm ngặt) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Reliable Structured JSON Extraction with Strict Schema Validation."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Enforce syntax validity at decode time using native strict JSON Schema / grammar-constrained generation whenever supported.
- Keep schemas shallow, explicit, and self-documenting with concise field descriptions and strict enums.
- Separate syntactic validity (valid JSON matching schema) from semantic validity (cross-field math, date ordering, ID existence).
- Design bounded repair loops that feed exact validation error paths back to the model rather than blind retries.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Target Output Schema** | Pydantic, Zod, or JSON Schema Draft-07/2020-12 definition with required fields and types. |
| **Source Document Corpus** | Representative unstructured inputs including noisy, partial, and multi-language samples. |
| **Nullability & Unknown Policy** | Rules for missing values (null vs. omitted vs. explicit 'unknown' enum). |
| **Model Provider Capabilities** | Whether the endpoint supports strict `response_format` / tool-schema constrained decoding. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Target Output Schema": "<Pydantic, Zod, or JSON Schema Draft-07/2020-12 d>",
  "Source Document Corpus": "<Representative unstructured inputs including noi>",
  "Nullability & Unknown Policy": "<Rules for missing values (null vs. omitted vs. e>",
  "Model Provider Capabilities": "<Whether the endpoint supports strict `response_f>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Design a Model-Friendly Strict Schema
  - Set `additionalProperties: false` on every object and list all properties in `required` (using union with `null` for optional values).
  - Replace open-ended string fields with explicit `enum` arrays wherever the domain has a finite set of categories.

### Step 2: Order Fields for Causal Reasoning
  - Place an optional short `reasoning` or `evidence_quote` field before final classification or numeric fields so autoregressive decoding grounds the answer first.
  - Avoid deeply nested recursive schemas that exceed provider nesting or union-count limits.

### Step 3: Enable Constrained Decoding or Tool-Call Binding
  - Configure the provider's strict structured output parameter (`strict: true`) or bind a single required extraction tool.
  - Set temperature to `0` (or `<= 0.1`) for deterministic extraction.

### Step 4: Run Post-Decode Semantic Validation
  - Validate parsed JSON against business rules (for example, `subtotal + tax == total`, valid ISO-8601 dates, non-overlapping intervals).
  - Check extracted values against source text when grounding is required.

### Step 5: Implement Bounded Error-Targeted Repair
  - If semantic validation fails, trigger at most 1 to 2 repair calls passing only the failing JSON path, error message, and relevant source snippet.
  - Route persistent failures to a dead-letter queue or human review rather than silently dropping records.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Schema Complexity Cap: Keep nesting depth <= 4 levels and total object properties <= 50 per extraction call; split larger documents into multi-pass extractions.
- Strict Optionality Pattern: In strict JSON Schema mode, declare optional fields as `"type": ["string", "null"]` and include them in `required`.
- Retry Cap: Limit automated schema/semantic repair retries to `max_retries = 2` to bound tail latency and token spend.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Asking for JSON in prose without `response_format` or tool schemas, leading to markdown fences or conversational preambles.
- [!] Forgetting `additionalProperties: false`, which causes strict mode APIs to reject the schema at request time.
- [!] Using `null` inconsistently so downstream consumers cannot distinguish 'not mentioned in text' from 'explicitly zero or none'.

### Verification Checklist
- [ ] Strict JSON Schema / Pydantic / Zod contract with `additionalProperties: false`.
- [ ] Deterministic extraction wrapper with constrained decoding enabled.
- [ ] Semantic validator covering cross-field invariants and format checks.
- [ ] Bounded repair handler and dead-letter logging for unrecoverable outputs.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-structured-outputs-json-schema.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-structured-outputs-json-schema` (Windows) or `~/.gemini/config/plugins/llm-structured-outputs-json-schema` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-structured-outputs-json-schema/` into `.agents/skills/llm-structured-outputs-json-schema` or `.claude/skills/llm-structured-outputs-json-schema`.

### Repository Layout / Cấu trúc tệp
```text
llm-structured-outputs-json-schema/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-structured-outputs-json-schema/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
