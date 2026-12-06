import { describe, expect, it } from "vitest"
import { applyAllowTeleportPreset, createDefaultDoc } from "./defaults"
import { configFileName, detectConfigKind, parseConfigText, serializeConfig } from "./io"
import { enumToIndex, GAME_ENUMS, getProp, indexToPreservedEnum, type JsonRecord } from "./types"

describe("V Rising Config Forge domain I/O", () => {
  it("strips UTF-8 BOM on import and auto-detects game vs host config kinds", () => {
    // Given
    const gameJsonWithBom = `\uFEFF${JSON.stringify({
      GameModeType: "PvE",
      ClanSize: 6,
      TeleportBoundItems: true,
    })}`
    const hostJson = JSON.stringify({
      Name: "Nosferatu Sanctuary",
      Port: 27015,
      QueryPort: 27016,
      MaxConnectedUsers: 12,
    })

    // When
    const parsedGame = parseConfigText(gameJsonWithBom)
    const parsedHost = parseConfigText(hostJson)

    // Then
    expect(parsedGame.ok).toBe(true)
    if (parsedGame.ok) {
      expect(parsedGame.doc.kind).toBe("game")
      expect(configFileName(parsedGame.doc.kind)).toBe("ServerGameSettings.json")
      expect(getProp(parsedGame.doc.data, "GameModeType")).toBe("PvE")
    }
    expect(parsedHost.ok).toBe(true)
    if (parsedHost.ok) {
      expect(parsedHost.doc.kind).toBe("host")
      expect(configFileName(parsedHost.doc.kind)).toBe("ServerHostSettings.json")
      expect(getProp(parsedHost.doc.data, "Port")).toBe(27015)
    }
  })

  it("preserves unknown keys, nested objects, arrays, and string/numeric enum representation on round-trip", () => {
    // Given
    const inputObj = {
      GameModeType: "PvP",
      GameDifficulty: 2,
      TeleportBoundItems: true,
      VBloodUnitSettings: [{ UnitId: -1905691330, DefaultUnlocked: true }],
      PlayerInteractionSettings: {
        TimeZone: "Local",
        VSPlayerWeekdayTime: { StartHour: 20, StartMinute: 0, EndHour: 22, EndMinute: 0 },
      },
      WarEventGameSettings: {
        Interval: 1,
        MajorDuration: 1,
      },
      CustomFutureKey: { nested: [1, 2, 3], flag: true },
    }
    const raw = JSON.stringify(inputObj, null, 2)

    // When
    const parsed = parseConfigText(raw)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    // Flip GameModeType from PvP (index 1) to PvE (index 0) while preserving string format,
    // and GameDifficulty from 2 to 1 while preserving numeric format
    const nextMode = indexToPreservedEnum(
      0,
      getProp(parsed.doc.data, "GameModeType"),
      GAME_ENUMS.GameModeType,
    )
    const nextDiff = indexToPreservedEnum(
      1,
      getProp(parsed.doc.data, "GameDifficulty"),
      GAME_ENUMS.GameDifficulty,
    )
    const updatedDoc = {
      ...parsed.doc,
      data: {
        ...parsed.doc.data,
        GameModeType: nextMode,
        GameDifficulty: nextDiff,
      },
    }
    const exported = serializeConfig(updatedDoc)
    const reparsed = JSON.parse(exported) as JsonRecord

    // Then
    expect(exported.endsWith("\n")).toBe(true)
    expect(enumToIndex("PvP", GAME_ENUMS.GameModeType, 0)).toBe(1)
    expect(getProp(reparsed, "GameModeType")).toBe("PvE")
    expect(getProp(reparsed, "GameDifficulty")).toBe(1)
    expect(getProp(reparsed, "VBloodUnitSettings")).toEqual(inputObj.VBloodUnitSettings)
    expect(getProp(reparsed, "PlayerInteractionSettings")).toEqual(inputObj.PlayerInteractionSettings)
    expect(getProp(reparsed, "WarEventGameSettings")).toEqual(inputObj.WarEventGameSettings)
    expect(getProp(reparsed, "CustomFutureKey")).toEqual(inputObj.CustomFutureKey)
  })

  it("applies the Allow teleport with any items preset by setting TeleportBoundItems and BatBoundItems to false", () => {
    // Given
    const doc = createDefaultDoc("game")
    expect(getProp(doc.data, "TeleportBoundItems")).toBe(true)

    // When
    const updated = { ...doc, data: applyAllowTeleportPreset(doc.data) }
    const exported = JSON.parse(serializeConfig(updated)) as JsonRecord

    // Then
    expect(getProp(exported, "TeleportBoundItems")).toBe(false)
    expect(getProp(exported, "BatBoundItems")).toBe(false)
    expect(detectConfigKind(exported)).toBe("game")
  })
})
