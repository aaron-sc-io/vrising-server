import {
  applyAllowTeleportPreset,
  DEFAULT_GAME_SETTINGS,
  isAllowTeleportPresetActive,
  MODELLED_GAME_KEYS,
} from "../domain/defaults"
import { CASTLE_HEART_LIMIT_TYPES, GAME_ENUMS, type Issue, type JsonRecord } from "../domain/types"
import { exactIssues } from "../domain/validation"
import {
  BooleanField,
  EnumField,
  NumberField,
  RawJsonKeyField,
  readBool,
  readNum,
  readRaw,
  readRec,
  TextField,
} from "./fields"

type GameEditorProps = {
  readonly title: string
  readonly data: JsonRecord
  readonly issues: readonly Issue[]
  readonly onChangeTitle: (nextTitle: string) => void
  readonly onChangeData: (nextData: JsonRecord) => void
  readonly onRawKeyErrorChange: (keyName: string, hasError: boolean) => void
}

const HEART_LEVELS = ["Level1", "Level2", "Level3", "Level4", "Level5"] as const
const DEFAULT_HEART_FLOORS: { readonly [K in (typeof HEART_LEVELS)[number]]: number } = {
  Level1: 50,
  Level2: 140,
  Level3: 240,
  Level4: 360,
  Level5: 550,
}
const DEFAULT_HEART_SERVANTS: { readonly [K in (typeof HEART_LEVELS)[number]]: number } = {
  Level1: 1,
  Level2: 3,
  Level3: 5,
  Level4: 7,
  Level5: 8,
}

export const GameEditor = ({
  title,
  data,
  issues,
  onChangeTitle,
  onChangeData,
  onRawKeyErrorChange,
}: GameEditorProps) => {
  const setTop = (key: string, value: unknown) => {
    onChangeData({ ...data, [key]: value })
  }

  const setNested = (sectionKey: string, fieldKey: string, value: unknown) => {
    const currentSection = readRec(data, sectionKey)
    onChangeData({
      ...data,
      [sectionKey]: {
        ...currentSection,
        [fieldKey]: value,
      },
    })
  }

  const setHeartLimit = (level: (typeof HEART_LEVELS)[number], fieldKey: string, value: number) => {
    const castle = readRec(data, "CastleStatModifiers_Global")
    const hearts = readRec(castle, "HeartLimits")
    const levelObj = readRec(hearts, level)
    onChangeData({
      ...data,
      CastleStatModifiers_Global: {
        ...castle,
        HeartLimits: {
          ...hearts,
          [level]: {
            ...levelObj,
            [fieldKey]: value,
          },
        },
      },
    })
  }

  const gameTime = readRec(data, "GameTimeModifiers")
  const vampireStats = readRec(data, "VampireStatModifiers")
  const unitGlobal = readRec(data, "UnitStatModifiers_Global")
  const unitVBlood = readRec(data, "UnitStatModifiers_VBlood")
  const equipGlobal = readRec(data, "EquipmentStatModifiers_Global")
  const castleGlobal = readRec(data, "CastleStatModifiers_Global")
  const heartLimits = readRec(castleGlobal, "HeartLimits")
  const traderMods = readRec(data, "TraderModifiers")

  const otherKeys = Object.keys(data).filter((k) => !MODELLED_GAME_KEYS.has(k))
  const teleportPresetActive = isAllowTeleportPresetActive(data)

  return (
    <>
      <section className="ledger-card ledger-card-highlight" aria-label="Quick presets">
        <div className="section-header">
          <div>
            <h2 className="section-title">Quick Presets &amp; Label</h2>
            <p className="section-subtitle">
              One-click server tweaks for common V Rising quality-of-life rules
            </p>
          </div>
          <span className={`badge ${teleportPresetActive ? "badge-ok" : "badge-warning"}`}>
            {teleportPresetActive ? "Teleport with items: ALLOWED" : "Teleport with items: RESTRICTED"}
          </span>
        </div>

        <div className="preset-row">
          <div style={{ flex: 1, minWidth: "240px" }}>
            <TextField
              label="Config Library Label"
              value={title}
              onChange={onChangeTitle}
              help="Internal name in your browser library (exported file is always ServerGameSettings.json)"
            />
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className={`btn ${teleportPresetActive ? "btn-gold" : "btn-primary"}`}
              aria-pressed={teleportPresetActive}
              onClick={() => onChangeData(applyAllowTeleportPreset(data))}
            >
              {teleportPresetActive
                ? "✓ Allow teleport with any items (Active)"
                : "Allow teleport with any items"}
            </button>
          </div>
        </div>
      </section>

      <section className="ledger-card" aria-label="Travel and Teleport">
        <div className="section-header">
          <div>
            <h2 className="section-title">1. Travel &amp; Teleport</h2>
            <p className="section-subtitle">Waygate item restrictions, Bat Form rules, and map waypoints</p>
          </div>
        </div>
        <div className="field-grid-2">
          <BooleanField
            label="Block waygate teleport while carrying resources"
            fieldKey="TeleportBoundItems"
            checked={readBool(data, "TeleportBoundItems", true)}
            help="Turn OFF to let players use waygates holding any items (ores, ingots, stone, etc.)"
            issues={exactIssues(issues, ["TeleportBoundItems"])}
            onChange={(v) => setTop("TeleportBoundItems", v)}
          />
          <BooleanField
            label="Block Bat Form flight while carrying resources"
            fieldKey="BatBoundItems"
            checked={readBool(data, "BatBoundItems", false)}
            help="Turn OFF so vampires can fly in Bat Form while carrying teleport-bound items"
            onChange={(v) => setTop("BatBoundItems", v)}
          />
          <BooleanField
            label="Block Bat Form flight while carrying Soul Shards"
            fieldKey="BatBoundShards"
            checked={readBool(data, "BatBoundShards", false)}
            help="When enabled, carrying a boss Soul Shard prevents transforming into Bat Form"
            onChange={(v) => setTop("BatBoundShards", v)}
          />
          <BooleanField
            label="Unlock all map waygates immediately"
            fieldKey="AllWaypointsUnlocked"
            checked={readBool(data, "AllWaypointsUnlocked", false)}
            help="Reveals and unlocks every Vampire Waygate on the map for all players from the start"
            onChange={(v) => setTop("AllWaypointsUnlocked", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="General and Mode">
        <div className="section-header">
          <div>
            <h2 className="section-title">2. General &amp; Mode</h2>
            <p className="section-subtitle">Difficulty, PvP/PvE mode, clan size, chat, and progression</p>
          </div>
        </div>
        <div className="field-grid-3">
          <EnumField
            label="Game Mode"
            fieldKey="GameModeType"
            rawValue={readRaw(data, "GameModeType", readRaw(DEFAULT_GAME_SETTINGS, "GameModeType"))}
            options={GAME_ENUMS.GameModeType}
            fallbackIndex={1}
            onChange={(v) => setTop("GameModeType", v)}
          />
          <EnumField
            label="Game Difficulty"
            fieldKey="GameDifficulty"
            rawValue={readRaw(data, "GameDifficulty", readRaw(DEFAULT_GAME_SETTINGS, "GameDifficulty"))}
            options={GAME_ENUMS.GameDifficulty}
            fallbackIndex={1}
            onChange={(v) => setTop("GameDifficulty", v)}
          />
          <NumberField
            label="Clan Size"
            fieldKey="ClanSize"
            value={readNum(data, "ClanSize", 4)}
            min={1}
            max={50}
            step={1}
            integer
            issues={exactIssues(issues, ["ClanSize"])}
            onChange={(v) => setTop("ClanSize", v)}
          />
          <EnumField
            label="Player Damage Mode"
            fieldKey="PlayerDamageMode"
            rawValue={readRaw(data, "PlayerDamageMode", readRaw(DEFAULT_GAME_SETTINGS, "PlayerDamageMode"))}
            options={GAME_ENUMS.PlayerDamageMode}
            fallbackIndex={0}
            onChange={(v) => setTop("PlayerDamageMode", v)}
          />
          <EnumField
            label="New Player PvP Protection"
            fieldKey="PvPProtectionMode"
            rawValue={readRaw(data, "PvPProtectionMode", readRaw(DEFAULT_GAME_SETTINGS, "PvPProtectionMode"))}
            options={GAME_ENUMS.PvPProtectionMode}
            fallbackIndex={3}
            onChange={(v) => setTop("PvPProtectionMode", v)}
          />
          <EnumField
            label="Soul Shard / Relic Spawn Type"
            fieldKey="RelicSpawnType"
            rawValue={readRaw(data, "RelicSpawnType", readRaw(DEFAULT_GAME_SETTINGS, "RelicSpawnType"))}
            options={GAME_ENUMS.RelicSpawnType}
            fallbackIndex={0}
            onChange={(v) => setTop("RelicSpawnType", v)}
          />
          <NumberField
            label="Weapon Slots"
            fieldKey="WeaponSlots"
            value={readNum(data, "WeaponSlots", 8)}
            min={1}
            max={8}
            step={1}
            integer
            issues={exactIssues(issues, ["WeaponSlots"])}
            onChange={(v) => setTop("WeaponSlots", v)}
          />
          <NumberField
            label="Starting Progression Level"
            fieldKey="StartingProgressionLevel"
            value={readNum(data, "StartingProgressionLevel", 0)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["StartingProgressionLevel"])}
            onChange={(v) => setTop("StartingProgressionLevel", v)}
          />
          <NumberField
            label="Journal VBlood Max Distance"
            fieldKey="JournalVBloodSourceUnitMaxDistance"
            value={readNum(data, "JournalVBloodSourceUnitMaxDistance", 25)}
            min={1}
            max={500}
            step={1}
            issues={exactIssues(issues, ["JournalVBloodSourceUnitMaxDistance"])}
            onChange={(v) => setTop("JournalVBloodSourceUnitMaxDistance", v)}
          />
          <NumberField
            label="Starter Equipment ID"
            fieldKey="StarterEquipmentId"
            value={readNum(data, "StarterEquipmentId", 0)}
            min={-2147483648}
            max={2147483647}
            step={1}
            integer
            onChange={(v) => setTop("StarterEquipmentId", v)}
          />
          <NumberField
            label="Starter Resources ID"
            fieldKey="StarterResourcesId"
            value={readNum(data, "StarterResourcesId", 0)}
            min={-2147483648}
            max={2147483647}
            step={1}
            integer
            onChange={(v) => setTop("StarterResourcesId", v)}
          />
        </div>
        <div className="checkbox-grid">
          <BooleanField
            label="Allow Global Chat"
            fieldKey="AllowGlobalChat"
            checked={readBool(data, "AllowGlobalChat", true)}
            onChange={(v) => setTop("AllowGlobalChat", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Death and Loot">
        <div className="section-header">
          <div>
            <h2 className="section-title">3. Death &amp; Loot</h2>
            <p className="section-subtitle">
              Grave permissions, blood-bound gear, durability loss, and enemy chests
            </p>
          </div>
        </div>
        <div className="field-grid-3">
          <EnumField
            label="Death Container Permission"
            fieldKey="DeathContainerPermission"
            rawValue={readRaw(
              data,
              "DeathContainerPermission",
              readRaw(DEFAULT_GAME_SETTINGS, "DeathContainerPermission"),
            )}
            options={GAME_ENUMS.DeathContainerPermission}
            fallbackIndex={0}
            onChange={(v) => setTop("DeathContainerPermission", v)}
          />
          <NumberField
            label="Death Durability Factor Loss"
            fieldKey="Death_DurabilityFactorLoss"
            value={readNum(data, "Death_DurabilityFactorLoss", 0.125)}
            min={0}
            max={1}
            step={0.025}
            issues={exactIssues(issues, ["Death_DurabilityFactorLoss"])}
            onChange={(v) => setTop("Death_DurabilityFactorLoss", v)}
          />
          <NumberField
            label="Durability Loss Dropped As Resources"
            fieldKey="Death_DurabilityLossFactorAsResources"
            value={readNum(data, "Death_DurabilityLossFactorAsResources", 1.0)}
            min={0}
            max={1}
            step={0.05}
            issues={exactIssues(issues, ["Death_DurabilityLossFactorAsResources"])}
            onChange={(v) => setTop("Death_DurabilityLossFactorAsResources", v)}
          />
          <NumberField
            label="PvP Vampire Respawn Modifier"
            fieldKey="PvPVampireRespawnModifier"
            value={readNum(data, "PvPVampireRespawnModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["PvPVampireRespawnModifier"])}
            onChange={(v) => setTop("PvPVampireRespawnModifier", v)}
          />
          <NumberField
            label="Soul Shard Durability Loss Rate"
            fieldKey="SoulShard_DurabilityLossRate"
            value={readNum(data, "SoulShard_DurabilityLossRate", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["SoulShard_DurabilityLossRate"])}
            onChange={(v) => setTop("SoulShard_DurabilityLossRate", v)}
          />
        </div>
        <div className="field-grid-2">
          <BooleanField
            label="Blood-Bound Equipment (Keep gear on death)"
            fieldKey="BloodBoundEquipment"
            checked={readBool(data, "BloodBoundEquipment", true)}
            onChange={(v) => setTop("BloodBoundEquipment", v)}
          />
          <BooleanField
            label="Can Loot Enemy Containers"
            fieldKey="CanLootEnemyContainers"
            checked={readBool(data, "CanLootEnemyContainers", true)}
            onChange={(v) => setTop("CanLootEnemyContainers", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Resources and Rates">
        <div className="section-header">
          <div>
            <h2 className="section-title">4. Resources &amp; Rates (Multipliers)</h2>
            <p className="section-subtitle">
              Harvest yield, inventory stack size, loot tables, and environmental drain
            </p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Material Yield Modifier (Global)"
            fieldKey="MaterialYieldModifier_Global"
            value={readNum(data, "MaterialYieldModifier_Global", 1.0)}
            min={0.25}
            max={3}
            step={0.25}
            issues={exactIssues(issues, ["MaterialYieldModifier_Global"])}
            onChange={(v) => setTop("MaterialYieldModifier_Global", v)}
          />
          <NumberField
            label="Blood Essence Yield Modifier"
            fieldKey="BloodEssenceYieldModifier"
            value={readNum(data, "BloodEssenceYieldModifier", 1.0)}
            min={0.25}
            max={3}
            step={0.25}
            issues={exactIssues(issues, ["BloodEssenceYieldModifier"])}
            onChange={(v) => setTop("BloodEssenceYieldModifier", v)}
          />
          <NumberField
            label="Inventory Stacks Modifier"
            fieldKey="InventoryStacksModifier"
            value={readNum(data, "InventoryStacksModifier", 1.0)}
            min={0.25}
            max={10}
            step={0.25}
            issues={exactIssues(issues, ["InventoryStacksModifier"])}
            onChange={(v) => setTop("InventoryStacksModifier", v)}
          />
          <NumberField
            label="Drop Table Modifier (General)"
            fieldKey="DropTableModifier_General"
            value={readNum(data, "DropTableModifier_General", 1.0)}
            min={0.25}
            max={10}
            step={0.25}
            issues={exactIssues(issues, ["DropTableModifier_General"])}
            onChange={(v) => setTop("DropTableModifier_General", v)}
          />
          <NumberField
            label="Drop Table Modifier (Missions)"
            fieldKey="DropTableModifier_Missions"
            value={readNum(data, "DropTableModifier_Missions", 1.0)}
            min={0.25}
            max={10}
            step={0.25}
            issues={exactIssues(issues, ["DropTableModifier_Missions"])}
            onChange={(v) => setTop("DropTableModifier_Missions", v)}
          />
          <NumberField
            label="Drop Table Modifier (Stygian Shards)"
            fieldKey="DropTableModifier_StygianShards"
            value={readNum(data, "DropTableModifier_StygianShards", 1.0)}
            min={0.25}
            max={10}
            step={0.25}
            issues={exactIssues(issues, ["DropTableModifier_StygianShards"])}
            onChange={(v) => setTop("DropTableModifier_StygianShards", v)}
          />
          <NumberField
            label="Blood Drain Modifier"
            fieldKey="BloodDrainModifier"
            value={readNum(data, "BloodDrainModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["BloodDrainModifier"])}
            onChange={(v) => setTop("BloodDrainModifier", v)}
          />
          <NumberField
            label="Durability Drain Modifier"
            fieldKey="DurabilityDrainModifier"
            value={readNum(data, "DurabilityDrainModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["DurabilityDrainModifier"])}
            onChange={(v) => setTop("DurabilityDrainModifier", v)}
          />
          <NumberField
            label="Garlic Area Strength Modifier"
            fieldKey="GarlicAreaStrengthModifier"
            value={readNum(data, "GarlicAreaStrengthModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["GarlicAreaStrengthModifier"])}
            onChange={(v) => setTop("GarlicAreaStrengthModifier", v)}
          />
          <NumberField
            label="Holy Area Strength Modifier"
            fieldKey="HolyAreaStrengthModifier"
            value={readNum(data, "HolyAreaStrengthModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["HolyAreaStrengthModifier"])}
            onChange={(v) => setTop("HolyAreaStrengthModifier", v)}
          />
          <NumberField
            label="Silver Strength Modifier"
            fieldKey="SilverStrengthModifier"
            value={readNum(data, "SilverStrengthModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["SilverStrengthModifier"])}
            onChange={(v) => setTop("SilverStrengthModifier", v)}
          />
          <NumberField
            label="Sun Damage Modifier"
            fieldKey="SunDamageModifier"
            value={readNum(data, "SunDamageModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["SunDamageModifier"])}
            onChange={(v) => setTop("SunDamageModifier", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Vampire and Equipment Stats">
        <div className="section-header">
          <div>
            <h2 className="section-title">5. Vampire &amp; Equipment Stats</h2>
            <p className="section-subtitle">
              VampireStatModifiers and EquipmentStatModifiers_Global multipliers
            </p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Vampire Max Health"
            fieldKey="Vampire.MaxHealthModifier"
            value={readNum(vampireStats, "MaxHealthModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "MaxHealthModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "MaxHealthModifier", v)}
          />
          <NumberField
            label="Vampire Physical Power"
            fieldKey="Vampire.PhysicalPowerModifier"
            value={readNum(vampireStats, "PhysicalPowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "PhysicalPowerModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "PhysicalPowerModifier", v)}
          />
          <NumberField
            label="Vampire Spell Power"
            fieldKey="Vampire.SpellPowerModifier"
            value={readNum(vampireStats, "SpellPowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "SpellPowerModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "SpellPowerModifier", v)}
          />
          <NumberField
            label="Vampire Resource Power"
            fieldKey="Vampire.ResourcePowerModifier"
            value={readNum(vampireStats, "ResourcePowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "ResourcePowerModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "ResourcePowerModifier", v)}
          />
          <NumberField
            label="Vampire Siege Power"
            fieldKey="Vampire.SiegePowerModifier"
            value={readNum(vampireStats, "SiegePowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "SiegePowerModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "SiegePowerModifier", v)}
          />
          <NumberField
            label="Vampire Damage Received"
            fieldKey="Vampire.DamageReceivedModifier"
            value={readNum(vampireStats, "DamageReceivedModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["VampireStatModifiers", "DamageReceivedModifier"])}
            onChange={(v) => setNested("VampireStatModifiers", "DamageReceivedModifier", v)}
          />
          <NumberField
            label="Revive Cancel Delay (s)"
            fieldKey="Vampire.ReviveCancelDelay"
            value={readNum(vampireStats, "ReviveCancelDelay", 5.0)}
            min={0}
            max={300}
            step={0.5}
            issues={exactIssues(issues, ["VampireStatModifiers", "ReviveCancelDelay"])}
            onChange={(v) => setNested("VampireStatModifiers", "ReviveCancelDelay", v)}
          />
          <NumberField
            label="Equipment Max Health"
            fieldKey="Equip.MaxHealthModifier"
            value={readNum(equipGlobal, "MaxHealthModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "MaxHealthModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "MaxHealthModifier", v)}
          />
          <NumberField
            label="Equipment Resource Yield"
            fieldKey="Equip.ResourceYieldModifier"
            value={readNum(equipGlobal, "ResourceYieldModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "ResourceYieldModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "ResourceYieldModifier", v)}
          />
          <NumberField
            label="Equipment Physical Power"
            fieldKey="Equip.PhysicalPowerModifier"
            value={readNum(equipGlobal, "PhysicalPowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "PhysicalPowerModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "PhysicalPowerModifier", v)}
          />
          <NumberField
            label="Equipment Spell Power"
            fieldKey="Equip.SpellPowerModifier"
            value={readNum(equipGlobal, "SpellPowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "SpellPowerModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "SpellPowerModifier", v)}
          />
          <NumberField
            label="Equipment Siege Power"
            fieldKey="Equip.SiegePowerModifier"
            value={readNum(equipGlobal, "SiegePowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "SiegePowerModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "SiegePowerModifier", v)}
          />
          <NumberField
            label="Equipment Movement Speed"
            fieldKey="Equip.MovementSpeedModifier"
            value={readNum(equipGlobal, "MovementSpeedModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.05}
            issues={exactIssues(issues, ["EquipmentStatModifiers_Global", "MovementSpeedModifier"])}
            onChange={(v) => setNested("EquipmentStatModifiers_Global", "MovementSpeedModifier", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Units and VBlood">
        <div className="section-header">
          <div>
            <h2 className="section-title">6. Units &amp; VBlood Bosses</h2>
            <p className="section-subtitle">UnitStatModifiers_Global and UnitStatModifiers_VBlood scaling</p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Global Unit Max Health"
            fieldKey="Unit.MaxHealthModifier"
            value={readNum(unitGlobal, "MaxHealthModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["UnitStatModifiers_Global", "MaxHealthModifier"])}
            onChange={(v) => setNested("UnitStatModifiers_Global", "MaxHealthModifier", v)}
          />
          <NumberField
            label="Global Unit Power"
            fieldKey="Unit.PowerModifier"
            value={readNum(unitGlobal, "PowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["UnitStatModifiers_Global", "PowerModifier"])}
            onChange={(v) => setNested("UnitStatModifiers_Global", "PowerModifier", v)}
          />
          <NumberField
            label="Global Unit Level Increase"
            fieldKey="Unit.LevelIncrease"
            value={readNum(unitGlobal, "LevelIncrease", 0)}
            min={-100}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["UnitStatModifiers_Global", "LevelIncrease"])}
            onChange={(v) => setNested("UnitStatModifiers_Global", "LevelIncrease", v)}
          />
          <NumberField
            label="VBlood Boss Max Health"
            fieldKey="VBlood.MaxHealthModifier"
            value={readNum(unitVBlood, "MaxHealthModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["UnitStatModifiers_VBlood", "MaxHealthModifier"])}
            onChange={(v) => setNested("UnitStatModifiers_VBlood", "MaxHealthModifier", v)}
          />
          <NumberField
            label="VBlood Boss Power"
            fieldKey="VBlood.PowerModifier"
            value={readNum(unitVBlood, "PowerModifier", 1.0)}
            min={0.01}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["UnitStatModifiers_VBlood", "PowerModifier"])}
            onChange={(v) => setNested("UnitStatModifiers_VBlood", "PowerModifier", v)}
          />
          <NumberField
            label="VBlood Boss Level Increase"
            fieldKey="VBlood.LevelIncrease"
            value={readNum(unitVBlood, "LevelIncrease", 0)}
            min={-100}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["UnitStatModifiers_VBlood", "LevelIncrease"])}
            onChange={(v) => setNested("UnitStatModifiers_VBlood", "LevelIncrease", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Castle and Siege">
        <div className="section-header">
          <div>
            <h2 className="section-title">7. Castle, Siege &amp; Heart Limits</h2>
            <p className="section-subtitle">
              Castle decay, siege timers, building limits, and Level 1–5 Heart limits
            </p>
          </div>
        </div>
        <div className="field-grid-3">
          <EnumField
            label="Castle Damage Mode"
            fieldKey="CastleDamageMode"
            rawValue={readRaw(data, "CastleDamageMode", readRaw(DEFAULT_GAME_SETTINGS, "CastleDamageMode"))}
            options={GAME_ENUMS.CastleDamageMode}
            fallbackIndex={0}
            onChange={(v) => setTop("CastleDamageMode", v)}
          />
          <EnumField
            label="Castle Heart Damage Mode"
            fieldKey="CastleHeartDamageMode"
            rawValue={readRaw(
              data,
              "CastleHeartDamageMode",
              readRaw(DEFAULT_GAME_SETTINGS, "CastleHeartDamageMode"),
            )}
            options={GAME_ENUMS.CastleHeartDamageMode}
            fallbackIndex={1}
            onChange={(v) => setTop("CastleHeartDamageMode", v)}
          />
          <EnumField
            label="Siege Weapon Health"
            fieldKey="SiegeWeaponHealth"
            rawValue={readRaw(data, "SiegeWeaponHealth", readRaw(DEFAULT_GAME_SETTINGS, "SiegeWeaponHealth"))}
            options={GAME_ENUMS.SiegeWeaponHealth}
            fallbackIndex={2}
            onChange={(v) => setTop("SiegeWeaponHealth", v)}
          />
          <EnumField
            label="Castle Heart Limit Type"
            fieldKey="CastleHeartLimitType"
            rawValue={readRaw(castleGlobal, "CastleHeartLimitType", "User")}
            options={CASTLE_HEART_LIMIT_TYPES}
            fallbackIndex={0}
            defaultAsString
            onChange={(v) => setNested("CastleStatModifiers_Global", "CastleHeartLimitType", v)}
          />
          <NumberField
            label="Castle Limit (Per User/Clan)"
            fieldKey="CastleLimit"
            value={readNum(castleGlobal, "CastleLimit", 2)}
            min={1}
            max={20}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "CastleLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "CastleLimit", v)}
          />
          <NumberField
            label="Minimum Distance Between Castles (Floors)"
            fieldKey="CastleMinimumDistanceInFloors"
            value={readNum(data, "CastleMinimumDistanceInFloors", 2)}
            min={0}
            max={50}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleMinimumDistanceInFloors"])}
            onChange={(v) => setTop("CastleMinimumDistanceInFloors", v)}
          />
          <NumberField
            label="Castle Decay Rate Modifier"
            fieldKey="CastleDecayRateModifier"
            value={readNum(data, "CastleDecayRateModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["CastleDecayRateModifier"])}
            onChange={(v) => setTop("CastleDecayRateModifier", v)}
          />
          <NumberField
            label="Castle Blood Essence Drain"
            fieldKey="CastleBloodEssenceDrainModifier"
            value={readNum(data, "CastleBloodEssenceDrainModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["CastleBloodEssenceDrainModifier"])}
            onChange={(v) => setTop("CastleBloodEssenceDrainModifier", v)}
          />
          <NumberField
            label="Castle Siege Timer (s)"
            fieldKey="CastleSiegeTimer"
            value={readNum(data, "CastleSiegeTimer", 420)}
            min={0}
            max={86400}
            step={30}
            issues={exactIssues(issues, ["CastleSiegeTimer"])}
            onChange={(v) => setTop("CastleSiegeTimer", v)}
          />
          <NumberField
            label="Castle Under Attack Timer (s)"
            fieldKey="CastleUnderAttackTimer"
            value={readNum(data, "CastleUnderAttackTimer", 60)}
            min={0}
            max={3600}
            step={10}
            issues={exactIssues(issues, ["CastleUnderAttackTimer"])}
            onChange={(v) => setTop("CastleUnderAttackTimer", v)}
          />
          <NumberField
            label="Castle Raid Timer (s)"
            fieldKey="CastleRaidTimer"
            value={readNum(data, "CastleRaidTimer", 600)}
            min={0}
            max={86400}
            step={60}
            issues={exactIssues(issues, ["CastleRaidTimer"])}
            onChange={(v) => setTop("CastleRaidTimer", v)}
          />
          <NumberField
            label="Castle Raid Protection Time (s)"
            fieldKey="CastleRaidProtectionTime"
            value={readNum(data, "CastleRaidProtectionTime", 1800)}
            min={0}
            max={604800}
            step={60}
            issues={exactIssues(issues, ["CastleRaidProtectionTime"])}
            onChange={(v) => setTop("CastleRaidProtectionTime", v)}
          />
          <NumberField
            label="Exposed Free Claim Timer (s)"
            fieldKey="CastleExposedFreeClaimTimer"
            value={readNum(data, "CastleExposedFreeClaimTimer", 300)}
            min={0}
            max={86400}
            step={30}
            issues={exactIssues(issues, ["CastleExposedFreeClaimTimer"])}
            onChange={(v) => setTop("CastleExposedFreeClaimTimer", v)}
          />
          <NumberField
            label="Castle Relocation Cooldown (s)"
            fieldKey="CastleRelocationCooldown"
            value={readNum(data, "CastleRelocationCooldown", 10800)}
            min={0}
            max={604800}
            step={60}
            issues={exactIssues(issues, ["CastleRelocationCooldown"])}
            onChange={(v) => setTop("CastleRelocationCooldown", v)}
          />
          <NumberField
            label="Castle Tick Period (s)"
            fieldKey="TickPeriod"
            value={readNum(castleGlobal, "TickPeriod", 5.0)}
            min={0.1}
            max={3600}
            step={0.5}
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "TickPeriod"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "TickPeriod", v)}
          />
          <NumberField
            label="Safety Box Limit"
            fieldKey="SafetyBoxLimit"
            value={readNum(castleGlobal, "SafetyBoxLimit", 1)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "SafetyBoxLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "SafetyBoxLimit", v)}
          />
          <NumberField
            label="Eye Structures Limit"
            fieldKey="EyeStructuresLimit"
            value={readNum(castleGlobal, "EyeStructuresLimit", 1)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "EyeStructuresLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "EyeStructuresLimit", v)}
          />
          <NumberField
            label="Tomb Limit"
            fieldKey="TombLimit"
            value={readNum(castleGlobal, "TombLimit", 12)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "TombLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "TombLimit", v)}
          />
          <NumberField
            label="Vermin Nest Limit"
            fieldKey="VerminNestLimit"
            value={readNum(castleGlobal, "VerminNestLimit", 4)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "VerminNestLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "VerminNestLimit", v)}
          />
          <NumberField
            label="Prison Cell Limit"
            fieldKey="PrisonCellLimit"
            value={readNum(castleGlobal, "PrisonCellLimit", 24)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "PrisonCellLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "PrisonCellLimit", v)}
          />
          <NumberField
            label="Nether Gate Limit"
            fieldKey="NetherGateLimit"
            value={readNum(castleGlobal, "NetherGateLimit", 1)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "NetherGateLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "NetherGateLimit", v)}
          />
          <NumberField
            label="Throne Of Darkness Limit"
            fieldKey="ThroneOfDarknessLimit"
            value={readNum(castleGlobal, "ThroneOfDarknessLimit", 1)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "ThroneOfDarknessLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "ThroneOfDarknessLimit", v)}
          />
          <NumberField
            label="Arena Station Limit"
            fieldKey="ArenaStationLimit"
            value={readNum(castleGlobal, "ArenaStationLimit", 5)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "ArenaStationLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "ArenaStationLimit", v)}
          />
          <NumberField
            label="Routing Station Limit"
            fieldKey="RoutingStationLimit"
            value={readNum(castleGlobal, "RoutingStationLimit", 10)}
            min={0}
            max={100}
            step={1}
            integer
            issues={exactIssues(issues, ["CastleStatModifiers_Global", "RoutingStationLimit"])}
            onChange={(v) => setNested("CastleStatModifiers_Global", "RoutingStationLimit", v)}
          />
        </div>

        <div className="checkbox-grid">
          <BooleanField
            label="Castle Relocation Enabled"
            fieldKey="CastleRelocationEnabled"
            checked={readBool(data, "CastleRelocationEnabled", true)}
            onChange={(v) => setTop("CastleRelocationEnabled", v)}
          />
          <BooleanField
            label="Announce Siege Weapon Spawn"
            fieldKey="AnnounceSiegeWeaponSpawn"
            checked={readBool(data, "AnnounceSiegeWeaponSpawn", true)}
            onChange={(v) => setTop("AnnounceSiegeWeaponSpawn", v)}
          />
          <BooleanField
            label="Show Siege Weapon Map Icon"
            fieldKey="ShowSiegeWeaponMapIcon"
            checked={readBool(data, "ShowSiegeWeaponMapIcon", false)}
            onChange={(v) => setTop("ShowSiegeWeaponMapIcon", v)}
          />
          <BooleanField
            label="Free Castle Raid"
            fieldKey="FreeCastleRaid"
            checked={readBool(data, "FreeCastleRaid", false)}
            onChange={(v) => setTop("FreeCastleRaid", v)}
          />
          <BooleanField
            label="Free Castle Claim"
            fieldKey="FreeCastleClaim"
            checked={readBool(data, "FreeCastleClaim", false)}
            onChange={(v) => setTop("FreeCastleClaim", v)}
          />
          <BooleanField
            label="Free Castle Destroy"
            fieldKey="FreeCastleDestroy"
            checked={readBool(data, "FreeCastleDestroy", false)}
            onChange={(v) => setTop("FreeCastleDestroy", v)}
          />
        </div>

        <div>
          <h3 className="section-title" style={{ fontSize: "0.9rem", marginBottom: "8px" }}>
            Castle Heart Tier Limits (Level 1 – Level 5)
          </h3>
          <table className="heart-table">
            <thead>
              <tr>
                <th>Heart Level</th>
                <th>Floor Limit (1..2000)</th>
                <th>Servant Limit (0..35)</th>
                <th>Height Limit (1..10)</th>
              </tr>
            </thead>
            <tbody>
              {HEART_LEVELS.map((lvl) => {
                const row = readRec(heartLimits, lvl)
                return (
                  <tr key={lvl}>
                    <td>
                      <strong>{lvl}</strong>
                    </td>
                    <td>
                      <NumberField
                        label={`${lvl} Floor Limit`}
                        value={readNum(row, "FloorLimit", DEFAULT_HEART_FLOORS[lvl])}
                        min={1}
                        max={2000}
                        integer
                        issues={exactIssues(issues, [
                          "CastleStatModifiers_Global",
                          "HeartLimits",
                          lvl,
                          "FloorLimit",
                        ])}
                        onChange={(v) => setHeartLimit(lvl, "FloorLimit", v)}
                      />
                    </td>
                    <td>
                      <NumberField
                        label={`${lvl} Servant Limit`}
                        value={readNum(row, "ServantLimit", DEFAULT_HEART_SERVANTS[lvl])}
                        min={0}
                        max={35}
                        integer
                        issues={exactIssues(issues, [
                          "CastleStatModifiers_Global",
                          "HeartLimits",
                          lvl,
                          "ServantLimit",
                        ])}
                        onChange={(v) => setHeartLimit(lvl, "ServantLimit", v)}
                      />
                    </td>
                    <td>
                      <NumberField
                        label={`${lvl} Height Limit`}
                        value={readNum(row, "HeightLimit", 3)}
                        min={1}
                        max={10}
                        integer
                        issues={exactIssues(issues, [
                          "CastleStatModifiers_Global",
                          "HeartLimits",
                          lvl,
                          "HeightLimit",
                        ])}
                        onChange={(v) => setHeartLimit(lvl, "HeightLimit", v)}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ledger-card" aria-label="Day Night and Blood Moon">
        <div className="section-header">
          <div>
            <h2 className="section-title">8. Day / Night &amp; Blood Moon</h2>
            <p className="section-subtitle">GameTimeModifiers daylight hours and Blood Moon cycle</p>
          </div>
        </div>
        <div className="field-grid-4">
          <NumberField
            label="Day Duration (Seconds)"
            fieldKey="DayDurationInSeconds"
            value={readNum(gameTime, "DayDurationInSeconds", 1080)}
            min={60}
            max={86400}
            step={60}
            issues={exactIssues(issues, ["GameTimeModifiers", "DayDurationInSeconds"])}
            onChange={(v) => setNested("GameTimeModifiers", "DayDurationInSeconds", v)}
          />
          <NumberField
            label="Day Start Hour"
            fieldKey="DayStartHour"
            value={readNum(gameTime, "DayStartHour", 9)}
            min={0}
            max={23}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "DayStartHour"])}
            onChange={(v) => setNested("GameTimeModifiers", "DayStartHour", v)}
          />
          <NumberField
            label="Day Start Minute"
            fieldKey="DayStartMinute"
            value={readNum(gameTime, "DayStartMinute", 0)}
            min={0}
            max={59}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "DayStartMinute"])}
            onChange={(v) => setNested("GameTimeModifiers", "DayStartMinute", v)}
          />
          <NumberField
            label="Day End Hour"
            fieldKey="DayEndHour"
            value={readNum(gameTime, "DayEndHour", 17)}
            min={0}
            max={23}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "DayEndHour"])}
            onChange={(v) => setNested("GameTimeModifiers", "DayEndHour", v)}
          />
          <NumberField
            label="Day End Minute"
            fieldKey="DayEndMinute"
            value={readNum(gameTime, "DayEndMinute", 0)}
            min={0}
            max={59}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "DayEndMinute"])}
            onChange={(v) => setNested("GameTimeModifiers", "DayEndMinute", v)}
          />
          <NumberField
            label="Blood Moon Frequency Min"
            fieldKey="BloodMoonFrequency_Min"
            value={readNum(gameTime, "BloodMoonFrequency_Min", 10)}
            min={1}
            max={365}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "BloodMoonFrequency_Min"])}
            onChange={(v) => setNested("GameTimeModifiers", "BloodMoonFrequency_Min", v)}
          />
          <NumberField
            label="Blood Moon Frequency Max"
            fieldKey="BloodMoonFrequency_Max"
            value={readNum(gameTime, "BloodMoonFrequency_Max", 18)}
            min={1}
            max={365}
            integer
            issues={exactIssues(issues, ["GameTimeModifiers", "BloodMoonFrequency_Max"])}
            onChange={(v) => setNested("GameTimeModifiers", "BloodMoonFrequency_Max", v)}
          />
          <NumberField
            label="Blood Moon Buff"
            fieldKey="BloodMoonBuff"
            value={readNum(gameTime, "BloodMoonBuff", 0.2)}
            min={0}
            max={5}
            step={0.05}
            issues={exactIssues(issues, ["GameTimeModifiers", "BloodMoonBuff"])}
            onChange={(v) => setNested("GameTimeModifiers", "BloodMoonBuff", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Crafting and Building">
        <div className="section-header">
          <div>
            <h2 className="section-title">9. Crafting, Refinement &amp; Building</h2>
            <p className="section-subtitle">
              Build/recipe costs, craft speeds, refinement rates, and servant conversion
            </p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Craft Rate Modifier"
            fieldKey="CraftRateModifier"
            value={readNum(data, "CraftRateModifier", 1.0)}
            min={0.25}
            max={6}
            step={0.25}
            issues={exactIssues(issues, ["CraftRateModifier"])}
            onChange={(v) => setTop("CraftRateModifier", v)}
          />
          <NumberField
            label="Refinement Rate Modifier"
            fieldKey="RefinementRateModifier"
            value={readNum(data, "RefinementRateModifier", 1.0)}
            min={0.25}
            max={6}
            step={0.25}
            issues={exactIssues(issues, ["RefinementRateModifier"])}
            onChange={(v) => setTop("RefinementRateModifier", v)}
          />
          <NumberField
            label="Dismantle Resource Modifier"
            fieldKey="DismantleResourceModifier"
            value={readNum(data, "DismantleResourceModifier", 1.0)}
            min={0}
            max={1}
            step={0.05}
            issues={exactIssues(issues, ["DismantleResourceModifier"])}
            onChange={(v) => setTop("DismantleResourceModifier", v)}
          />
          <NumberField
            label="Build Cost Modifier"
            fieldKey="BuildCostModifier"
            value={readNum(data, "BuildCostModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["BuildCostModifier"])}
            onChange={(v) => setTop("BuildCostModifier", v)}
          />
          <NumberField
            label="Recipe Cost Modifier"
            fieldKey="RecipeCostModifier"
            value={readNum(data, "RecipeCostModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["RecipeCostModifier"])}
            onChange={(v) => setTop("RecipeCostModifier", v)}
          />
          <NumberField
            label="Refinement Cost Modifier"
            fieldKey="RefinementCostModifier"
            value={readNum(data, "RefinementCostModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["RefinementCostModifier"])}
            onChange={(v) => setTop("RefinementCostModifier", v)}
          />
          <NumberField
            label="Research Cost Modifier"
            fieldKey="ResearchCostModifier"
            value={readNum(data, "ResearchCostModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["ResearchCostModifier"])}
            onChange={(v) => setTop("ResearchCostModifier", v)}
          />
          <NumberField
            label="Research Time Modifier"
            fieldKey="ResearchTimeModifier"
            value={readNum(data, "ResearchTimeModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["ResearchTimeModifier"])}
            onChange={(v) => setTop("ResearchTimeModifier", v)}
          />
          <NumberField
            label="Servant Convert Rate Modifier"
            fieldKey="ServantConvertRateModifier"
            value={readNum(data, "ServantConvertRateModifier", 1.0)}
            min={0.25}
            max={10}
            step={0.25}
            issues={exactIssues(issues, ["ServantConvertRateModifier"])}
            onChange={(v) => setTop("ServantConvertRateModifier", v)}
          />
          <NumberField
            label="Repair Cost Modifier"
            fieldKey="RepairCostModifier"
            value={readNum(data, "RepairCostModifier", 1.0)}
            min={0}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["RepairCostModifier"])}
            onChange={(v) => setTop("RepairCostModifier", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Inactivity and Disconnected">
        <div className="section-header">
          <div>
            <h2 className="section-title">10. Inactivity &amp; Disconnected Vampires</h2>
            <p className="section-subtitle">Offline vampire cleanup timers and sun immunity on disconnect</p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Inactivity Kill Time Min (s)"
            fieldKey="InactivityKillTimeMin"
            value={readNum(data, "InactivityKillTimeMin", 3600)}
            min={0}
            max={31536000}
            step={60}
            integer
            issues={exactIssues(issues, ["InactivityKillTimeMin"])}
            onChange={(v) => setTop("InactivityKillTimeMin", v)}
          />
          <NumberField
            label="Inactivity Kill Time Max (s)"
            fieldKey="InactivityKillTimeMax"
            value={readNum(data, "InactivityKillTimeMax", 604800)}
            min={0}
            max={31536000}
            step={60}
            integer
            issues={exactIssues(issues, ["InactivityKillTimeMax"])}
            onChange={(v) => setTop("InactivityKillTimeMax", v)}
          />
          <NumberField
            label="Inactivity Safe Time Addition (s)"
            fieldKey="InactivityKillSafeTimeAddition"
            value={readNum(data, "InactivityKillSafeTimeAddition", 172800)}
            min={0}
            max={31536000}
            step={60}
            integer
            issues={exactIssues(issues, ["InactivityKillSafeTimeAddition"])}
            onChange={(v) => setTop("InactivityKillSafeTimeAddition", v)}
          />
          <NumberField
            label="Inactivity Max Item Level"
            fieldKey="InactivityKillTimerMaxItemLevel"
            value={readNum(data, "InactivityKillTimerMaxItemLevel", 84)}
            min={0}
            max={255}
            step={1}
            integer
            issues={exactIssues(issues, ["InactivityKillTimerMaxItemLevel"])}
            onChange={(v) => setTop("InactivityKillTimerMaxItemLevel", v)}
          />
          <NumberField
            label="Disable Disconnected Dead Timer (s)"
            fieldKey="DisableDisconnectedDeadTimer"
            value={readNum(data, "DisableDisconnectedDeadTimer", 60)}
            min={0}
            max={86400}
            step={10}
            integer
            issues={exactIssues(issues, ["DisableDisconnectedDeadTimer"])}
            onChange={(v) => setTop("DisableDisconnectedDeadTimer", v)}
          />
          <NumberField
            label="Disconnected Sun Immunity Time (s)"
            fieldKey="DisconnectedSunImmunityTime"
            value={readNum(data, "DisconnectedSunImmunityTime", 300)}
            min={0}
            max={3600}
            step={10}
            issues={exactIssues(issues, ["DisconnectedSunImmunityTime"])}
            onChange={(v) => setTop("DisconnectedSunImmunityTime", v)}
          />
        </div>
        <div className="field-grid-2">
          <BooleanField
            label="Inactivity Kill Enabled"
            fieldKey="InactivityKillEnabled"
            checked={readBool(data, "InactivityKillEnabled", true)}
            onChange={(v) => setTop("InactivityKillEnabled", v)}
          />
          <BooleanField
            label="Disable Disconnected Dead Enabled"
            fieldKey="DisableDisconnectedDeadEnabled"
            checked={readBool(data, "DisableDisconnectedDeadEnabled", true)}
            onChange={(v) => setTop("DisableDisconnectedDeadEnabled", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Trader">
        <div className="section-header">
          <div>
            <h2 className="section-title">11. Trader Modifiers</h2>
            <p className="section-subtitle">Vendor stock, pricing, and restock intervals</p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Trader Stock Modifier"
            fieldKey="Trader.StockModifier"
            value={readNum(traderMods, "StockModifier", 1.0)}
            min={0.1}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["TraderModifiers", "StockModifier"])}
            onChange={(v) => setNested("TraderModifiers", "StockModifier", v)}
          />
          <NumberField
            label="Trader Price Modifier"
            fieldKey="Trader.PriceModifier"
            value={readNum(traderMods, "PriceModifier", 1.0)}
            min={0.1}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["TraderModifiers", "PriceModifier"])}
            onChange={(v) => setNested("TraderModifiers", "PriceModifier", v)}
          />
          <NumberField
            label="Trader Restock Timer Modifier"
            fieldKey="Trader.RestockTimerModifier"
            value={readNum(traderMods, "RestockTimerModifier", 1.0)}
            min={0.1}
            max={10}
            step={0.1}
            issues={exactIssues(issues, ["TraderModifiers", "RestockTimerModifier"])}
            onChange={(v) => setNested("TraderModifiers", "RestockTimerModifier", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Advanced and Other keys">
        <div className="section-header">
          <div>
            <h2 className="section-title">12. Advanced / Other Keys ({otherKeys.length})</h2>
            <p className="section-subtitle">
              Arrays, nested structs, and any additional keys preserved losslessly from the JSON file
            </p>
          </div>
        </div>
        {otherKeys.length === 0 ? (
          <p className="field-help">No additional keys present on this document.</p>
        ) : (
          <div className="field-grid-2">
            {otherKeys.map((keyName) => (
              <RawJsonKeyField
                key={keyName}
                keyName={keyName}
                value={data[keyName]}
                onChange={(nextVal, hasError) => {
                  onRawKeyErrorChange(keyName, hasError)
                  if (!hasError) {
                    setTop(keyName, nextVal)
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
