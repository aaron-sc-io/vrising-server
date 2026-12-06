import { z } from "zod"
import { nextUniqueId } from "./defaults"
import { type ConfigDoc, type ConfigKind, getProp, type JsonRecord } from "./types"

// File and browser-storage boundaries. Untrusted JSON is parsed at the boundary here.

const JsonRecordSchema: z.ZodType<JsonRecord> = z.record(z.string(), z.unknown())

const HOST_SIGNATURE_KEYS = [
  "Port",
  "QueryPort",
  "MaxConnectedUsers",
  "MaxConnectedAdmins",
  "SaveName",
  "ServerFps",
  "ListOnSteam",
  "ListOnEOS",
  "GameSettingsPreset",
  "Rcon",
] as const

const GAME_SIGNATURE_KEYS = [
  "GameModeType",
  "GameDifficulty",
  "ClanSize",
  "TeleportBoundItems",
  "BatBoundItems",
  "MaterialYieldModifier_Global",
  "BloodEssenceYieldModifier",
  "CastleStatModifiers_Global",
  "VampireStatModifiers",
  "GameTimeModifiers",
] as const

export const stripBom = (text: string): string => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)

export const detectConfigKind = (record: JsonRecord, filenameHint?: string): ConfigKind => {
  if (filenameHint !== undefined) {
    const lower = filenameHint.toLowerCase()
    if (lower.includes("host")) return "host"
    if (lower.includes("game")) return "game"
  }
  let hostScore = 0
  let gameScore = 0
  for (const key of HOST_SIGNATURE_KEYS) {
    if (key in record) hostScore += 1
  }
  for (const key of GAME_SIGNATURE_KEYS) {
    if (key in record) gameScore += 1
  }
  if (hostScore > gameScore) return "host"
  if (gameScore > hostScore) return "game"
  if ("Name" in record && !("ClanSize" in record)) return "host"
  return "game"
}

export type ParseConfigResult =
  | { readonly ok: true; readonly doc: ConfigDoc }
  | { readonly ok: false; readonly problems: readonly string[] }

export const parseConfigText = (
  rawText: string,
  existingDocs: readonly ConfigDoc[] = [],
  filenameHint?: string,
): ParseConfigResult => {
  const cleanText = stripBom(rawText)
  const json = parseJson(cleanText)
  if (!json.ok) {
    return { ok: false, problems: [`Not valid JSON: ${json.message}`] }
  }
  if (typeof json.value !== "object" || json.value === null || Array.isArray(json.value)) {
    return { ok: false, problems: ["Root value must be a JSON object ({ ... })."] }
  }
  const parsed = JsonRecordSchema.safeParse(json.value)
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((i) => `${i.path.map(String).join(".") || "(root)"}: ${i.message}`),
    }
  }

  const data = parsed.data
  const kind = detectConfigKind(data, filenameHint)
  const existingIds = existingDocs.map((d) => d.id)
  const serverName = getProp(data, "Name")
  const baseName =
    filenameHint !== undefined && filenameHint.trim() !== ""
      ? filenameHint.replace(/\.json$/i, "")
      : kind === "host" && typeof serverName === "string" && serverName.trim() !== ""
        ? serverName.trim()
        : kind === "game"
          ? "Imported Game Settings"
          : "Imported Host Settings"

  return {
    ok: true,
    doc: {
      id: nextUniqueId(baseName, existingIds),
      title: baseName.slice(0, 60),
      kind,
      data,
    },
  }
}

export const serializeConfig = (doc: ConfigDoc): string => `${JSON.stringify(doc.data, null, 2)}\n`

export const configFileName = (kind: ConfigKind): string =>
  kind === "game" ? "ServerGameSettings.json" : "ServerHostSettings.json"

const STORAGE_KEY = "vrising-config-forge.library.v1"

const StoredDocSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  kind: z.enum(["game", "host"]),
  data: JsonRecordSchema,
})

const StoredLibrarySchema = z.array(z.unknown())

export type KeyValueStore = Pick<Storage, "getItem" | "setItem">

export const loadLibrary = (store: KeyValueStore): readonly ConfigDoc[] => {
  const raw = store.getItem(STORAGE_KEY)
  if (raw === null) return []
  const parsed = parseJson(raw)
  const shape = StoredLibrarySchema.safeParse(parsed.ok ? parsed.value : undefined)
  if (!shape.success) return []
  return shape.data.flatMap((entry) => {
    const doc = StoredDocSchema.safeParse(entry)
    return doc.success ? [doc.data] : []
  })
}

export const saveLibrary = (store: KeyValueStore, docs: readonly ConfigDoc[]): void => {
  store.setItem(STORAGE_KEY, JSON.stringify(docs))
}

export type JsonResult =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly message: string }

export const parseJson = (text: string): JsonResult => {
  try {
    return { ok: true, value: JSON.parse(stripBom(text)) }
  } catch (e) {
    if (e instanceof SyntaxError) return { ok: false, message: e.message }
    throw e
  }
}
