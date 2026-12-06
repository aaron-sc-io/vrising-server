import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { type KeyValueStore, loadLibrary, serializeConfig } from "../domain/io"
import { getProp, type JsonRecord } from "../domain/types"
import { App } from "./App"

afterEach(() => {
  cleanup()
})

const createMemoryStore = (initial: string | null = null): KeyValueStore => {
  let raw = initial
  return {
    getItem: () => raw,
    setItem: (_k, next) => {
      raw = next
    },
  }
}

describe("V Rising Config Forge UI", () => {
  it("renders title, Travel & Teleport section first, and autosaves initial library to storage", () => {
    // Given
    const store = createMemoryStore()

    // When
    render(<App storage={store} />)

    // Then
    expect(screen.getByText("V Rising Config Forge")).toBeDefined()
    expect(screen.getByText("1. Travel & Teleport")).toBeDefined()
    expect(screen.getByLabelText(/Block waygate teleport while carrying resources/)).toBeDefined()
    expect(loadLibrary(store).length).toBe(2)
  })

  it("flips TeleportBoundItems to false in exported JSON when clicking the quick preset button", () => {
    // Given
    const store = createMemoryStore()
    render(<App storage={store} />)
    const initialDoc = loadLibrary(store)[0]
    expect(initialDoc !== undefined ? getProp(initialDoc.data, "TeleportBoundItems") : undefined).toBe(true)

    // When clicking the quick preset button
    const presetBtn = screen.getByRole("button", { name: /Allow teleport with any items/ })
    fireEvent.click(presetBtn)

    // Then TeleportBoundItems and BatBoundItems become false in storage and serialized JSON
    const savedDoc = loadLibrary(store)[0]
    expect(savedDoc).toBeDefined()
    if (savedDoc !== undefined) {
      const exported = JSON.parse(serializeConfig(savedDoc)) as JsonRecord
      expect(getProp(exported, "TeleportBoundItems")).toBe(false)
      expect(getProp(exported, "BatBoundItems")).toBe(false)
    }
  })

  it("disables Download ServerGameSettings.json when a numeric range error exists and shows Host preset warning", () => {
    // Given
    const store = createMemoryStore()
    render(<App storage={store} />)
    const downloadBtn = screen.getByRole("button", { name: "Download ServerGameSettings.json" })
    expect(downloadBtn.hasAttribute("disabled")).toBe(false)

    // When setting Clan Size out of range (999 > 50)
    const clanSizeInput = screen.getByLabelText("Clan Size")
    fireEvent.change(clanSizeInput, { target: { value: "999" } })
    fireEvent.blur(clanSizeInput)

    // Then Download button is disabled and inline error is displayed
    expect(downloadBtn.hasAttribute("disabled")).toBe(true)
    expect(screen.getAllByText(/Clan Size must be between 1 and 50/).length).toBeGreaterThan(0)

    // When switching to the Host config in the sidebar and entering a GameSettingsPreset
    const hostCard = screen.getByText("ServerHostSettings")
    fireEvent.click(hostCard)
    const presetInput = screen.getByLabelText("Game Settings Preset")
    fireEvent.change(presetInput, { target: { value: "StandardPvE" } })

    // Then non-blocking warning appears while Download ServerHostSettings.json remains enabled
    expect(
      screen.getByText(
        /A preset overrides ServerGameSettings.json — leave empty for your game settings to apply/,
      ),
    ).toBeDefined()
    const hostDownloadBtn = screen.getByRole("button", { name: "Download ServerHostSettings.json" })
    expect(hostDownloadBtn.hasAttribute("disabled")).toBe(false)
  })
})
