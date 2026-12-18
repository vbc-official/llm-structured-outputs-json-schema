#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="177"
SKILL_SLUG="llm-structured-outputs-json-schema"
REPO_URL="https://github.com/vbc-official/llm-structured-outputs-json-schema.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Target Output Schema" "Pydantic, Zod, or JSON Schema Draft-07/2020-12 definition with required fields and types."
  printf '  - %s: %s\n' "Source Document Corpus" "Representative unstructured inputs including noisy, partial, and multi-language samples."
  printf '  - %s: %s\n' "Nullability & Unknown Policy" "Rules for missing values (null vs. omitted vs. explicit 'unknown' enum)."
  printf '  - %s: %s\n' "Model Provider Capabilities" "Whether the endpoint supports strict `response_format` / tool-schema constrained decoding."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Strict JSON Schema / Pydantic / Zod contract with `additionalProperties: false`."
  printf '%s\n' "2. [ ] Deterministic extraction wrapper with constrained decoding enabled."
  printf '%s\n' "3. [ ] Semantic validator covering cross-field invariants and format checks."
  printf '%s\n' "4. [ ] Bounded repair handler and dead-letter logging for unrecoverable outputs."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
