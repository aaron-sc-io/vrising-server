export type ConfigKind = "game" | "host"

export type JsonRecord = { readonly [key: string]: unknown }

export const getProp = (rec: JsonRecord, key: string): unknown => rec[key]

export type ConfigDoc = {
  readonly id: string
  readonly title: string
  readonly kind: ConfigKind
  readonly data: JsonRecord
}

export type Severity = "error" | "warning"
export type IssuePath = readonly (string | number)[]
export type Issue = {
  readonly severity: Severity
  readonly path: IssuePath
  readonly message: string
}

export type EnumOption = {
  readonly num: number
  readonly name: string
  readonly label: string
}

export const GAME_ENUMS = {
  GameDifficulty: [
    { num: 0, name: "Relaxed", label: "0 — Relaxed" },
    { num: 1, name: "Normal", label: "1 — Normal" },
    { num: 2, name: "Brutal", label: "2 — Brutal" },
  ],
  GameModeType: [
    { num: 0, name: "PvE", label: "0 — PvE" },
    { num: 1, name: "PvP", label: "1 — PvP" },
  ],
  CastleDamageMode: [
    { num: 0, name: "Never", label: "0 — Never" },
    { num: 1, name: "Always", label: "1 — Always" },
    { num: 2, name: "TimeRestricted", label: "2 — TimeRestricted" },
  ],
  SiegeWeaponHealth: [
    { num: 0, name: "VeryLow", label: "0 — VeryLow" },
    { num: 1, name: "Low", label: "1 — Low" },
    { num: 2, name: "Normal", label: "2 — Normal" },
    { num: 3, name: "High", label: "3 — High" },
    { num: 4, name: "VeryHigh", label: "4 — VeryHigh" },
  ],
  PlayerDamageMode: [
    { num: 0, name: "Always", label: "0 — Always" },
    { num: 1, name: "TimeRestricted", label: "1 — TimeRestricted" },
  ],
  CastleHeartDamageMode: [
    { num: 0, name: "CanBeDestroyedOnlyWhenDecaying", label: "0 — CanBeDestroyedOnlyWhenDecaying" },
    { num: 1, name: "CanBeDestroyedByPlayers", label: "1 — CanBeDestroyedByPlayers" },
    { num: 2, name: "CanBeSeizedOrDestroyedByPlayers", label: "2 — CanBeSeizedOrDestroyedByPlayers" },
  ],
  PvPProtectionMode: [
    { num: 0, name: "Disabled", label: "0 — Disabled" },
    { num: 1, name: "VeryShort", label: "1 — VeryShort" },
    { num: 2, name: "Short", label: "2 — Short" },
    { num: 3, name: "Medium", label: "3 — Medium" },
    { num: 4, name: "Long", label: "4 — Long" },
  ],
  DeathContainerPermission: [
    { num: 0, name: "Anyone", label: "0 — Anyone" },
    { num: 1, name: "ClanMembers", label: "1 — ClanMembers" },
    { num: 2, name: "OnlySelf", label: "2 — OnlySelf" },
  ],
  RelicSpawnType: [
    { num: 0, name: "Unique", label: "0 — Unique" },
    { num: 1, name: "Plentiful", label: "1 — Plentiful" },
  ],
} as const satisfies { readonly [key: string]: readonly EnumOption[] }

export type GameEnumKey = keyof typeof GAME_ENUMS

export const CASTLE_HEART_LIMIT_TYPES = [
  { num: 0, name: "User", label: "User (Per Player)" },
  { num: 1, name: "Clan", label: "Clan (Per Clan)" },
] as const satisfies readonly EnumOption[]

/**
 * Converts a raw enum value (number or string) to its canonical numeric index for UI selects.
 */
export const enumToIndex = (raw: unknown, options: readonly EnumOption[], fallbackIndex: number): number => {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const match = options.find((o) => o.num === raw)
    if (match !== undefined) return match.num
  }
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase()
    const byName = options.find((o) => o.name.toLowerCase() === lower)
    if (byName !== undefined) return byName.num
    const asNum = Number(lower)
    if (Number.isFinite(asNum)) {
      const byNum = options.find((o) => o.num === asNum)
      if (byNum !== undefined) return byNum.num
    }
  }
  return fallbackIndex
}

/**
 * Updates an enum field while preserving whether the existing file stored a string or a number.
 */
export const indexToPreservedEnum = (
  nextNum: number,
  currentRaw: unknown,
  options: readonly EnumOption[],
  defaultAsString = false,
): number | string => {
  const opt = options.find((o) => o.num === nextNum) ?? options[0]
  const useString = typeof currentRaw === "string" || (currentRaw === undefined && defaultAsString)
  if (useString && opt !== undefined) {
    return opt.name
  }
  return opt !== undefined ? opt.num : nextNum
}
