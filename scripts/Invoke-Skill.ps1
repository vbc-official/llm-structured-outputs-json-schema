<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-structured-outputs-json-schema.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-structured-outputs-json-schema'
)

$ErrorActionPreference = 'Stop'
$SkillId = '177'
$SkillSlug = 'llm-structured-outputs-json-schema'
$RepoUrl = 'https://github.com/vbc-official/llm-structured-outputs-json-schema.git'

$RequiredInputs = @(
    @{ Field = 'Target Output Schema'; Detail = 'Pydantic, Zod, or JSON Schema Draft-07/2020-12 definition with required fields and types.' },
    @{ Field = 'Source Document Corpus'; Detail = 'Representative unstructured inputs including noisy, partial, and multi-language samples.' },
    @{ Field = 'Nullability & Unknown Policy'; Detail = 'Rules for missing values (null vs. omitted vs. explicit ''unknown'' enum).' },
    @{ Field = 'Model Provider Capabilities'; Detail = 'Whether the endpoint supports strict `response_format` / tool-schema constrained decoding.' }
)
$Checklist = @(
    'Strict JSON Schema / Pydantic / Zod contract with `additionalProperties: false`.',
    'Deterministic extraction wrapper with constrained decoding enabled.',
    'Semantic validator covering cross-field invariants and format checks.',
    'Bounded repair handler and dead-letter logging for unrecoverable outputs.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Reliable Structured JSON Extraction with Strict Schema Validation'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
