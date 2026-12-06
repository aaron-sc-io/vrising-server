import { useEffect, useId, useState } from "react"
import { parseJson } from "../domain/io"
import {
  type EnumOption,
  enumToIndex,
  type Issue,
  indexToPreservedEnum,
  type JsonRecord,
} from "../domain/types"

export const FieldIssues = ({ issues }: { readonly issues: readonly Issue[] }) => {
  if (issues.length === 0) return null
  return (
    <div className="inline-issues" role="alert">
      {issues.map((issue) => (
        <div
          key={`${issue.path.join(".")}-${issue.severity}-${issue.message}`}
          className={`inline-issue ${issue.severity}`}
        >
          <span>{issue.severity === "error" ? "Error:" : "Warning:"}</span>
          <span>{issue.message}</span>
        </div>
      ))}
    </div>
  )
}

export const IssueCountBadges = ({ issues }: { readonly issues: readonly Issue[] }) => {
  const errors = issues.filter((i) => i.severity === "error").length
  const warnings = issues.filter((i) => i.severity === "warning").length
  if (errors === 0 && warnings === 0) return null
  return (
    <span style={{ display: "inline-flex", gap: "4px" }}>
      {errors > 0 && (
        <span className="badge badge-error" title={`${String(errors)} error(s)`}>
          {errors} {errors === 1 ? "err" : "errs"}
        </span>
      )}
      {warnings > 0 && (
        <span className="badge badge-warning" title={`${String(warnings)} warning(s)`}>
          {warnings} {warnings === 1 ? "warn" : "warns"}
        </span>
      )}
    </span>
  )
}

type NumberFieldProps = {
  readonly label: string
  readonly fieldKey?: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step?: number
  readonly integer?: boolean
  readonly help?: string
  readonly issues?: readonly Issue[]
  readonly onChange: (next: number) => void
}

export const NumberField = ({
  label,
  fieldKey,
  value,
  min,
  max,
  step = 1,
  integer = false,
  help,
  issues = [],
  onChange,
}: NumberFieldProps) => {
  const inputId = useId()
  const [draft, setDraft] = useState<string>(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const hasError = issues.some((i) => i.severity === "error")

  return (
    <div className="field-wrap">
      <div className="field-label-row">
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
        <span className="field-range-hint">
          {fieldKey !== undefined ? `${fieldKey} · ` : ""}
          {min}..{max}
        </span>
      </div>
      <input
        id={inputId}
        type="number"
        className={`field-input ${hasError ? "has-error" : ""}`}
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(e) => {
          const raw = e.target.value
          setDraft(raw)
          const trimmed = raw.trim()
          if (trimmed !== "" && trimmed !== "-" && trimmed !== ".") {
            const parsed = Number(trimmed)
            if (Number.isFinite(parsed)) {
              onChange(integer ? Math.trunc(parsed) : parsed)
            }
          }
        }}
        onBlur={(e) => {
          const trimmed = e.target.value.trim()
          const parsed = Number(trimmed)
          if (trimmed === "" || !Number.isFinite(parsed)) {
            setDraft(String(value))
            return
          }
          const normalized = integer ? Math.trunc(parsed) : parsed
          setDraft(String(normalized))
          if (normalized !== value) {
            onChange(normalized)
          }
        }}
      />
      {help !== undefined && <p className="field-help">{help}</p>}
      <FieldIssues issues={issues} />
    </div>
  )
}

type BooleanFieldProps = {
  readonly label: string
  readonly fieldKey?: string
  readonly checked: boolean
  readonly help?: string
  readonly issues?: readonly Issue[]
  readonly onChange: (next: boolean) => void
}

export const BooleanField = ({
  label,
  fieldKey,
  checked,
  help,
  issues = [],
  onChange,
}: BooleanFieldProps) => {
  const inputId = useId()
  return (
    <div className="field-wrap">
      <label htmlFor={inputId} className={`checkbox-pill ${checked ? "checked" : ""}`}>
        <input id={inputId} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", flex: 1 }}>
          <div className="field-label-row">
            <span className="field-label">{label}</span>
            {fieldKey !== undefined && <span className="field-range-hint">{fieldKey}</span>}
          </div>
          {help !== undefined && <p className="field-help">{help}</p>}
        </div>
      </label>
      <FieldIssues issues={issues} />
    </div>
  )
}

type EnumFieldProps = {
  readonly label: string
  readonly fieldKey?: string
  readonly rawValue: unknown
  readonly options: readonly EnumOption[]
  readonly fallbackIndex?: number
  readonly defaultAsString?: boolean
  readonly help?: string
  readonly onChange: (nextPreserved: number | string) => void
}

export const EnumField = ({
  label,
  fieldKey,
  rawValue,
  options,
  fallbackIndex = 0,
  defaultAsString = false,
  help,
  onChange,
}: EnumFieldProps) => {
  const selectId = useId()
  const currentIdx = enumToIndex(rawValue, options, fallbackIndex)
  const storedFormat = typeof rawValue === "string" ? `"${rawValue}"` : String(rawValue ?? currentIdx)

  return (
    <div className="field-wrap">
      <div className="field-label-row">
        <label htmlFor={selectId} className="field-label">
          {label}
        </label>
        <span className="field-range-hint">
          {fieldKey !== undefined ? `${fieldKey} ` : ""}({storedFormat})
        </span>
      </div>
      <select
        id={selectId}
        className="field-select"
        value={currentIdx}
        onChange={(e) => {
          const nextIdx = Number(e.target.value)
          onChange(indexToPreservedEnum(nextIdx, rawValue, options, defaultAsString))
        }}
      >
        {options.map((opt) => (
          <option key={opt.num} value={opt.num}>
            {opt.label}
          </option>
        ))}
      </select>
      {help !== undefined && <p className="field-help">{help}</p>}
    </div>
  )
}

type TextFieldProps = {
  readonly label: string
  readonly fieldKey?: string
  readonly value: string
  readonly placeholder?: string
  readonly help?: string
  readonly issues?: readonly Issue[]
  readonly onChange: (next: string) => void
}

export const TextField = ({
  label,
  fieldKey,
  value,
  placeholder,
  help,
  issues = [],
  onChange,
}: TextFieldProps) => {
  const inputId = useId()
  const hasError = issues.some((i) => i.severity === "error")

  return (
    <div className="field-wrap">
      <div className="field-label-row">
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
        {fieldKey !== undefined && <span className="field-range-hint">{fieldKey}</span>}
      </div>
      <input
        id={inputId}
        type="text"
        placeholder={placeholder}
        className={`field-input ${hasError ? "has-error" : ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {help !== undefined && <p className="field-help">{help}</p>}
      <FieldIssues issues={issues} />
    </div>
  )
}

type RawJsonKeyFieldProps = {
  readonly keyName: string
  readonly value: unknown
  readonly onChange: (nextValue: unknown, hasSyntaxError: boolean) => void
}

export const RawJsonKeyField = ({ keyName, value, onChange }: RawJsonKeyFieldProps) => {
  const textareaId = useId()
  const [draft, setDraft] = useState<string>(() => JSON.stringify(value, null, 2))
  const [syntaxErr, setSyntaxErr] = useState<string | null>(null)

  useEffect(() => {
    setDraft(JSON.stringify(value, null, 2))
    setSyntaxErr(null)
  }, [value])

  return (
    <div className="field-wrap">
      <div className="field-label-row">
        <label htmlFor={textareaId} className="field-label">
          {keyName}
        </label>
        <span className="field-range-hint">Raw JSON</span>
      </div>
      <textarea
        id={textareaId}
        rows={4}
        className={`field-textarea mono ${syntaxErr !== null ? "has-error" : ""}`}
        value={draft}
        onChange={(e) => {
          const raw = e.target.value
          setDraft(raw)
          const parsed = parseJson(raw)
          if (!parsed.ok) {
            setSyntaxErr(`Invalid JSON: ${parsed.message}`)
            onChange(value, true)
            return
          }
          setSyntaxErr(null)
          onChange(parsed.value, false)
        }}
      />
      {syntaxErr !== null && (
        <div className="inline-issues" role="alert">
          <div className="inline-issue error">
            <span>Error:</span>
            <span>{syntaxErr}</span>
          </div>
        </div>
      )}
    </div>
  )
}

export const asNumber = (raw: unknown, fallback: number): number =>
  typeof raw === "number" && Number.isFinite(raw) ? raw : fallback

export const asBoolean = (raw: unknown, fallback: boolean): boolean =>
  typeof raw === "boolean" ? raw : fallback

export const asString = (raw: unknown, fallback: string): string => (typeof raw === "string" ? raw : fallback)

export const asRecord = (raw: unknown): JsonRecord =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as JsonRecord) : {}

export const readNum = (rec: JsonRecord, key: string, fallback: number): number =>
  asNumber(rec[key], fallback)

export const readBool = (rec: JsonRecord, key: string, fallback: boolean): boolean =>
  asBoolean(rec[key], fallback)

export const readStr = (rec: JsonRecord, key: string, fallback: string): string =>
  asString(rec[key], fallback)

export const readRec = (rec: JsonRecord, key: string): JsonRecord => asRecord(rec[key])

export const readRaw = (rec: JsonRecord, key: string, fallback?: unknown): unknown => rec[key] ?? fallback
