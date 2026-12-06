import { type ConfigDoc, getProp, type Issue, type IssuePath, type JsonRecord } from "./types"

const error = (path: IssuePath, message: string): Issue => ({ severity: "error", path, message })
const warning = (path: IssuePath, message: string): Issue => ({ severity: "warning", path, message })

export type NumericRule = {
  readonly path: IssuePath
  readonly label: string
  readonly min: number
  readonly max: number
  readonly integer?: boolean
}

export const GAME_NUMERIC_RULES: readonly NumericRule[] = [
  { path: ["ClanSize"], label: "Clan Size", min: 1, max: 50, integer: true },
  { path: ["MaterialYieldModifier_Global"], label: "Material Yield Modifier", min: 0.25, max: 3 },
  { path: ["BloodEssenceYieldModifier"], label: "Blood Essence Yield Modifier", min: 0.25, max: 3 },
  { path: ["CraftRateModifier"], label: "Craft Rate Modifier", min: 0.25, max: 6 },
  { path: ["RefinementRateModifier"], label: "Refinement Rate Modifier", min: 0.25, max: 6 },
  { path: ["DismantleResourceModifier"], label: "Dismantle Resource Modifier", min: 0, max: 1 },
  { path: ["InventoryStacksModifier"], label: "Inventory Stacks Modifier", min: 0.25, max: 10 },
  { path: ["DropTableModifier_General"], label: "Drop Table Modifier (General)", min: 0.25, max: 10 },
  { path: ["DropTableModifier_Missions"], label: "Drop Table Modifier (Missions)", min: 0.25, max: 10 },
  {
    path: ["DropTableModifier_StygianShards"],
    label: "Drop Table Modifier (Stygian Shards)",
    min: 0.25,
    max: 10,
  },
  { path: ["SoulShard_DurabilityLossRate"], label: "Soul Shard Durability Loss Rate", min: 0, max: 10 },
  { path: ["BloodDrainModifier"], label: "Blood Drain Modifier", min: 0, max: 10 },
  { path: ["DurabilityDrainModifier"], label: "Durability Drain Modifier", min: 0, max: 10 },
  { path: ["GarlicAreaStrengthModifier"], label: "Garlic Area Strength Modifier", min: 0, max: 10 },
  { path: ["HolyAreaStrengthModifier"], label: "Holy Area Strength Modifier", min: 0, max: 10 },
  { path: ["SilverStrengthModifier"], label: "Silver Strength Modifier", min: 0, max: 10 },
  { path: ["SunDamageModifier"], label: "Sun Damage Modifier", min: 0, max: 10 },
  { path: ["CastleDecayRateModifier"], label: "Castle Decay Rate Modifier", min: 0, max: 10 },
  {
    path: ["CastleBloodEssenceDrainModifier"],
    label: "Castle Blood Essence Drain Modifier",
    min: 0,
    max: 10,
  },
  { path: ["BuildCostModifier"], label: "Build Cost Modifier", min: 0, max: 10 },
  { path: ["RecipeCostModifier"], label: "Recipe Cost Modifier", min: 0, max: 10 },
  { path: ["ResearchCostModifier"], label: "Research Cost Modifier", min: 0, max: 10 },
  { path: ["RefinementCostModifier"], label: "Refinement Cost Modifier", min: 0, max: 10 },
  { path: ["ResearchTimeModifier"], label: "Research Time Modifier", min: 0, max: 10 },
  { path: ["ServantConvertRateModifier"], label: "Servant Convert Rate Modifier", min: 0.25, max: 10 },
  { path: ["RepairCostModifier"], label: "Repair Cost Modifier", min: 0, max: 10 },
  { path: ["Death_DurabilityFactorLoss"], label: "Death Durability Factor Loss", min: 0, max: 1 },
  {
    path: ["Death_DurabilityLossFactorAsResources"],
    label: "Death Durability Loss Factor As Resources",
    min: 0,
    max: 1,
  },
  { path: ["WeaponSlots"], label: "Weapon Slots", min: 1, max: 8, integer: true },
  {
    path: ["StartingProgressionLevel"],
    label: "Starting Progression Level",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleMinimumDistanceInFloors"],
    label: "Castle Minimum Distance In Floors",
    min: 0,
    max: 50,
    integer: true,
  },
  {
    path: ["InactivityKillTimeMin"],
    label: "Inactivity Kill Time Min",
    min: 0,
    max: 31536000,
    integer: true,
  },
  {
    path: ["InactivityKillTimeMax"],
    label: "Inactivity Kill Time Max",
    min: 0,
    max: 31536000,
    integer: true,
  },
  {
    path: ["InactivityKillSafeTimeAddition"],
    label: "Inactivity Kill Safe Time Addition",
    min: 0,
    max: 31536000,
    integer: true,
  },
  {
    path: ["InactivityKillTimerMaxItemLevel"],
    label: "Inactivity Kill Timer Max Item Level",
    min: 0,
    max: 255,
    integer: true,
  },
  {
    path: ["DisableDisconnectedDeadTimer"],
    label: "Disable Disconnected Dead Timer",
    min: 0,
    max: 86400,
    integer: true,
  },
  { path: ["DisconnectedSunImmunityTime"], label: "Disconnected Sun Immunity Time", min: 0, max: 3600 },
  { path: ["JournalVBloodSourceUnitMaxDistance"], label: "Journal VBlood Max Distance", min: 1, max: 500 },
  { path: ["PvPVampireRespawnModifier"], label: "PvP Vampire Respawn Modifier", min: 0, max: 10 },
  { path: ["CastleSiegeTimer"], label: "Castle Siege Timer", min: 0, max: 86400 },
  { path: ["CastleUnderAttackTimer"], label: "Castle Under Attack Timer", min: 0, max: 3600 },
  { path: ["CastleRaidTimer"], label: "Castle Raid Timer", min: 0, max: 86400 },
  { path: ["CastleRaidProtectionTime"], label: "Castle Raid Protection Time", min: 0, max: 604800 },
  { path: ["CastleExposedFreeClaimTimer"], label: "Castle Exposed Free Claim Timer", min: 0, max: 86400 },
  { path: ["CastleRelocationCooldown"], label: "Castle Relocation Cooldown", min: 0, max: 604800 },
  {
    path: ["GameTimeModifiers", "DayDurationInSeconds"],
    label: "Day Duration (Seconds)",
    min: 60,
    max: 86400,
  },
  { path: ["GameTimeModifiers", "DayStartHour"], label: "Day Start Hour", min: 0, max: 23, integer: true },
  {
    path: ["GameTimeModifiers", "DayStartMinute"],
    label: "Day Start Minute",
    min: 0,
    max: 59,
    integer: true,
  },
  { path: ["GameTimeModifiers", "DayEndHour"], label: "Day End Hour", min: 0, max: 23, integer: true },
  { path: ["GameTimeModifiers", "DayEndMinute"], label: "Day End Minute", min: 0, max: 59, integer: true },
  {
    path: ["GameTimeModifiers", "BloodMoonFrequency_Min"],
    label: "Blood Moon Frequency Min",
    min: 1,
    max: 365,
    integer: true,
  },
  {
    path: ["GameTimeModifiers", "BloodMoonFrequency_Max"],
    label: "Blood Moon Frequency Max",
    min: 1,
    max: 365,
    integer: true,
  },
  { path: ["GameTimeModifiers", "BloodMoonBuff"], label: "Blood Moon Buff", min: 0, max: 5 },
  {
    path: ["VampireStatModifiers", "MaxHealthModifier"],
    label: "Vampire Max Health Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["VampireStatModifiers", "PhysicalPowerModifier"],
    label: "Vampire Physical Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["VampireStatModifiers", "SpellPowerModifier"],
    label: "Vampire Spell Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["VampireStatModifiers", "ResourcePowerModifier"],
    label: "Vampire Resource Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["VampireStatModifiers", "SiegePowerModifier"],
    label: "Vampire Siege Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["VampireStatModifiers", "DamageReceivedModifier"],
    label: "Vampire Damage Received Modifier",
    min: 0.01,
    max: 10,
  },
  { path: ["VampireStatModifiers", "ReviveCancelDelay"], label: "Revive Cancel Delay", min: 0, max: 300 },
  {
    path: ["UnitStatModifiers_Global", "MaxHealthModifier"],
    label: "Unit Max Health Modifier",
    min: 0.01,
    max: 10,
  },
  { path: ["UnitStatModifiers_Global", "PowerModifier"], label: "Unit Power Modifier", min: 0.01, max: 10 },
  {
    path: ["UnitStatModifiers_Global", "LevelIncrease"],
    label: "Unit Level Increase",
    min: -100,
    max: 100,
    integer: true,
  },
  {
    path: ["UnitStatModifiers_VBlood", "MaxHealthModifier"],
    label: "VBlood Max Health Modifier",
    min: 0.01,
    max: 10,
  },
  { path: ["UnitStatModifiers_VBlood", "PowerModifier"], label: "VBlood Power Modifier", min: 0.01, max: 10 },
  {
    path: ["UnitStatModifiers_VBlood", "LevelIncrease"],
    label: "VBlood Level Increase",
    min: -100,
    max: 100,
    integer: true,
  },
  {
    path: ["EquipmentStatModifiers_Global", "MaxHealthModifier"],
    label: "Equipment Max Health Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["EquipmentStatModifiers_Global", "ResourceYieldModifier"],
    label: "Equipment Resource Yield Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["EquipmentStatModifiers_Global", "PhysicalPowerModifier"],
    label: "Equipment Physical Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["EquipmentStatModifiers_Global", "SpellPowerModifier"],
    label: "Equipment Spell Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["EquipmentStatModifiers_Global", "SiegePowerModifier"],
    label: "Equipment Siege Power Modifier",
    min: 0.01,
    max: 10,
  },
  {
    path: ["EquipmentStatModifiers_Global", "MovementSpeedModifier"],
    label: "Equipment Movement Speed Modifier",
    min: 0.01,
    max: 10,
  },
  { path: ["CastleStatModifiers_Global", "TickPeriod"], label: "Castle Tick Period", min: 0.1, max: 3600 },
  {
    path: ["CastleStatModifiers_Global", "SafetyBoxLimit"],
    label: "Safety Box Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "EyeStructuresLimit"],
    label: "Eye Structures Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  { path: ["CastleStatModifiers_Global", "TombLimit"], label: "Tomb Limit", min: 0, max: 100, integer: true },
  {
    path: ["CastleStatModifiers_Global", "VerminNestLimit"],
    label: "Vermin Nest Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "PrisonCellLimit"],
    label: "Prison Cell Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "CastleLimit"],
    label: "Castle Limit",
    min: 1,
    max: 20,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "NetherGateLimit"],
    label: "Nether Gate Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "ThroneOfDarknessLimit"],
    label: "Throne Of Darkness Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "ArenaStationLimit"],
    label: "Arena Station Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  {
    path: ["CastleStatModifiers_Global", "RoutingStationLimit"],
    label: "Routing Station Limit",
    min: 0,
    max: 100,
    integer: true,
  },
  ...(["Level1", "Level2", "Level3", "Level4", "Level5"] as const).flatMap((lvl) => [
    {
      path: ["CastleStatModifiers_Global", "HeartLimits", lvl, "FloorLimit"],
      label: `Heart ${lvl} Floor Limit`,
      min: 1,
      max: 2000,
      integer: true,
    },
    {
      path: ["CastleStatModifiers_Global", "HeartLimits", lvl, "ServantLimit"],
      label: `Heart ${lvl} Servant Limit`,
      min: 0,
      max: 35,
      integer: true,
    },
    {
      path: ["CastleStatModifiers_Global", "HeartLimits", lvl, "HeightLimit"],
      label: `Heart ${lvl} Height Limit`,
      min: 1,
      max: 10,
      integer: true,
    },
  ]),
  { path: ["TraderModifiers", "StockModifier"], label: "Trader Stock Modifier", min: 0.1, max: 10 },
  { path: ["TraderModifiers", "PriceModifier"], label: "Trader Price Modifier", min: 0.1, max: 10 },
  {
    path: ["TraderModifiers", "RestockTimerModifier"],
    label: "Trader Restock Timer Modifier",
    min: 0.1,
    max: 10,
  },
]

export const HOST_NUMERIC_RULES: readonly NumericRule[] = [
  { path: ["Port"], label: "Game Port", min: 1, max: 65535, integer: true },
  { path: ["QueryPort"], label: "Query Port", min: 1, max: 65535, integer: true },
  { path: ["MaxConnectedUsers"], label: "Max Connected Users", min: 1, max: 128, integer: true },
  { path: ["MaxConnectedAdmins"], label: "Max Connected Admins", min: 0, max: 128, integer: true },
  { path: ["ServerFps"], label: "Server FPS", min: 10, max: 120, integer: true },
  { path: ["AutoSaveCount"], label: "Auto Save Count", min: 1, max: 1000, integer: true },
  { path: ["AutoSaveInterval"], label: "Auto Save Interval", min: 10, max: 86400, integer: true },
  { path: ["Rcon", "Port"], label: "RCON Port", min: 1, max: 65535, integer: true },
]

export const getAtPath = (obj: JsonRecord, path: IssuePath): unknown => {
  let current: unknown = obj
  for (const segment of path) {
    if (typeof current !== "object" || current === null || Array.isArray(current)) {
      return undefined
    }
    current = (current as JsonRecord)[String(segment)]
  }
  return current
}

const checkRules = (data: JsonRecord, rules: readonly NumericRule[]): readonly Issue[] => {
  const issues: Issue[] = []
  for (const rule of rules) {
    const val = getAtPath(data, rule.path)
    if (val === undefined) continue
    if (typeof val !== "number" || !Number.isFinite(val)) {
      issues.push(error(rule.path, `${rule.label} must be a valid number`))
      continue
    }
    if (rule.integer === true && !Number.isInteger(val)) {
      issues.push(error(rule.path, `${rule.label} must be an integer`))
    }
    if (val < rule.min || val > rule.max) {
      issues.push(
        error(rule.path, `${rule.label} must be between ${String(rule.min)} and ${String(rule.max)}`),
      )
    }
  }
  return issues
}

export const validateDoc = (doc: ConfigDoc): readonly Issue[] => {
  if (doc.kind === "game") {
    const issues: Issue[] = [...checkRules(doc.data, GAME_NUMERIC_RULES)]
    const minKill = getAtPath(doc.data, ["InactivityKillTimeMin"])
    const maxKill = getAtPath(doc.data, ["InactivityKillTimeMax"])
    if (typeof minKill === "number" && typeof maxKill === "number" && minKill > maxKill) {
      issues.push(
        warning(
          ["InactivityKillTimeMax"],
          "Inactivity Kill Time Max is smaller than Inactivity Kill Time Min.",
        ),
      )
    }
    const bmMin = getAtPath(doc.data, ["GameTimeModifiers", "BloodMoonFrequency_Min"])
    const bmMax = getAtPath(doc.data, ["GameTimeModifiers", "BloodMoonFrequency_Max"])
    if (typeof bmMin === "number" && typeof bmMax === "number" && bmMin > bmMax) {
      issues.push(
        warning(
          ["GameTimeModifiers", "BloodMoonFrequency_Max"],
          "Blood Moon Frequency Max is smaller than Blood Moon Frequency Min.",
        ),
      )
    }
    if (getProp(doc.data, "TeleportBoundItems") === true) {
      issues.push(
        warning(
          ["TeleportBoundItems"],
          "Resource teleportation is currently blocked. Turn OFF (or use the Quick Preset above) to let players use waygates with ores and items.",
        ),
      )
    }
    return issues
  }

  const issues: Issue[] = [...checkRules(doc.data, HOST_NUMERIC_RULES)]
  const preset = getProp(doc.data, "GameSettingsPreset")
  if (typeof preset === "string" && preset.trim() !== "") {
    issues.push(
      warning(
        ["GameSettingsPreset"],
        "A preset overrides ServerGameSettings.json — leave empty for your game settings to apply.",
      ),
    )
  }
  const name = getProp(doc.data, "Name")
  if (typeof name === "string" && name.trim() === "") {
    issues.push(warning(["Name"], "Server Name is blank; players may have trouble finding your server."))
  }
  const saveName = getProp(doc.data, "SaveName")
  if (typeof saveName === "string" && saveName.trim() === "") {
    issues.push(error(["SaveName"], "SaveName cannot be empty."))
  }
  return issues
}

export const hasErrors = (issues: readonly Issue[]): boolean => issues.some((i) => i.severity === "error")

export const exactIssues = (issues: readonly Issue[], path: IssuePath): readonly Issue[] =>
  issues.filter((i) => i.path.length === path.length && i.path.every((seg, idx) => seg === path[idx]))
