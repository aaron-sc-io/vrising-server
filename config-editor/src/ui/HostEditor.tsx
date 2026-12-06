import { MODELLED_HOST_KEYS } from "../domain/defaults"
import type { Issue, JsonRecord } from "../domain/types"
import { exactIssues } from "../domain/validation"
import {
  BooleanField,
  NumberField,
  RawJsonKeyField,
  readBool,
  readNum,
  readRec,
  readStr,
  TextField,
} from "./fields"

type HostEditorProps = {
  readonly title: string
  readonly data: JsonRecord
  readonly issues: readonly Issue[]
  readonly onChangeTitle: (nextTitle: string) => void
  readonly onChangeData: (nextData: JsonRecord) => void
  readonly onRawKeyErrorChange: (keyName: string, hasError: boolean) => void
}

export const HostEditor = ({
  title,
  data,
  issues,
  onChangeTitle,
  onChangeData,
  onRawKeyErrorChange,
}: HostEditorProps) => {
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

  const apiObj = readRec(data, "API")
  const rconObj = readRec(data, "Rcon")
  const otherKeys = Object.keys(data).filter((k) => !MODELLED_HOST_KEYS.has(k))

  return (
    <>
      <section className="ledger-card ledger-card-highlight" aria-label="Host identity">
        <div className="section-header">
          <div>
            <h2 className="section-title">1. Server Identity &amp; Listing</h2>
            <p className="section-subtitle">
              Server name, description, password, and Steam/EOS browser visibility
            </p>
          </div>
        </div>
        <div className="field-grid-2">
          <TextField
            label="Config Library Label"
            value={title}
            onChange={onChangeTitle}
            help="Internal name in your browser library (exported file is always ServerHostSettings.json)"
          />
          <TextField
            label="Server Name"
            fieldKey="Name"
            value={readStr(data, "Name", "")}
            issues={exactIssues(issues, ["Name"])}
            onChange={(v) => setTop("Name", v)}
          />
          <TextField
            label="Server Description"
            fieldKey="Description"
            value={readStr(data, "Description", "")}
            onChange={(v) => setTop("Description", v)}
          />
          <TextField
            label="Server Password"
            fieldKey="Password"
            value={readStr(data, "Password", "")}
            placeholder="(Leave empty for public server)"
            onChange={(v) => setTop("Password", v)}
          />
        </div>
        <div className="field-grid-3">
          <BooleanField
            label="VAC / Secure Mode"
            fieldKey="Secure"
            checked={readBool(data, "Secure", true)}
            onChange={(v) => setTop("Secure", v)}
          />
          <BooleanField
            label="List On Steam"
            fieldKey="ListOnSteam"
            checked={readBool(data, "ListOnSteam", false)}
            onChange={(v) => setTop("ListOnSteam", v)}
          />
          <BooleanField
            label="List On Epic Online Services (EOS)"
            fieldKey="ListOnEOS"
            checked={readBool(data, "ListOnEOS", false)}
            onChange={(v) => setTop("ListOnEOS", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Network and Performance">
        <div className="section-header">
          <div>
            <h2 className="section-title">2. Network, Slots &amp; Performance</h2>
            <p className="section-subtitle">UDP ports, player capacity, and server tick rate</p>
          </div>
        </div>
        <div className="field-grid-3">
          <NumberField
            label="Game Port (UDP)"
            fieldKey="Port"
            value={readNum(data, "Port", 9876)}
            min={1}
            max={65535}
            integer
            issues={exactIssues(issues, ["Port"])}
            onChange={(v) => setTop("Port", v)}
          />
          <NumberField
            label="Query Port (UDP)"
            fieldKey="QueryPort"
            value={readNum(data, "QueryPort", 9877)}
            min={1}
            max={65535}
            integer
            issues={exactIssues(issues, ["QueryPort"])}
            onChange={(v) => setTop("QueryPort", v)}
          />
          <NumberField
            label="Server FPS"
            fieldKey="ServerFps"
            value={readNum(data, "ServerFps", 30)}
            min={10}
            max={120}
            integer
            issues={exactIssues(issues, ["ServerFps"])}
            onChange={(v) => setTop("ServerFps", v)}
          />
          <NumberField
            label="Max Connected Users"
            fieldKey="MaxConnectedUsers"
            value={readNum(data, "MaxConnectedUsers", 40)}
            min={1}
            max={128}
            integer
            issues={exactIssues(issues, ["MaxConnectedUsers"])}
            onChange={(v) => setTop("MaxConnectedUsers", v)}
          />
          <NumberField
            label="Max Connected Admins"
            fieldKey="MaxConnectedAdmins"
            value={readNum(data, "MaxConnectedAdmins", 4)}
            min={0}
            max={128}
            integer
            issues={exactIssues(issues, ["MaxConnectedAdmins"])}
            onChange={(v) => setTop("MaxConnectedAdmins", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Saves and Presets">
        <div className="section-header">
          <div>
            <h2 className="section-title">3. World Saves &amp; Presets</h2>
            <p className="section-subtitle">Save directory name, autosave frequency, and preset overrides</p>
          </div>
        </div>
        <div className="field-grid-3">
          <TextField
            label="Save Name"
            fieldKey="SaveName"
            value={readStr(data, "SaveName", "world1")}
            issues={exactIssues(issues, ["SaveName"])}
            onChange={(v) => setTop("SaveName", v)}
          />
          <NumberField
            label="Auto Save Count"
            fieldKey="AutoSaveCount"
            value={readNum(data, "AutoSaveCount", 20)}
            min={1}
            max={1000}
            integer
            issues={exactIssues(issues, ["AutoSaveCount"])}
            onChange={(v) => setTop("AutoSaveCount", v)}
          />
          <NumberField
            label="Auto Save Interval (s)"
            fieldKey="AutoSaveInterval"
            value={readNum(data, "AutoSaveInterval", 120)}
            min={10}
            max={86400}
            integer
            issues={exactIssues(issues, ["AutoSaveInterval"])}
            onChange={(v) => setTop("AutoSaveInterval", v)}
          />
        </div>
        <div className="field-grid-2">
          <TextField
            label="Game Settings Preset"
            fieldKey="GameSettingsPreset"
            value={readStr(data, "GameSettingsPreset", "")}
            placeholder="(Leave empty so ServerGameSettings.json applies)"
            help="Leave empty for your custom ServerGameSettings.json rules to take effect"
            issues={exactIssues(issues, ["GameSettingsPreset"])}
            onChange={(v) => setTop("GameSettingsPreset", v)}
          />
          <TextField
            label="Game Difficulty Preset"
            fieldKey="GameDifficultyPreset"
            value={readStr(data, "GameDifficultyPreset", "")}
            placeholder="(Optional difficulty preset name)"
            onChange={(v) => setTop("GameDifficultyPreset", v)}
          />
        </div>
        <div className="field-grid-3">
          <BooleanField
            label="Compress Save Files"
            fieldKey="CompressSaveFiles"
            checked={readBool(data, "CompressSaveFiles", true)}
            onChange={(v) => setTop("CompressSaveFiles", v)}
          />
          <BooleanField
            label="Admin Only Debug Events"
            fieldKey="AdminOnlyDebugEvents"
            checked={readBool(data, "AdminOnlyDebugEvents", true)}
            onChange={(v) => setTop("AdminOnlyDebugEvents", v)}
          />
          <BooleanField
            label="Disable Debug Events"
            fieldKey="DisableDebugEvents"
            checked={readBool(data, "DisableDebugEvents", false)}
            onChange={(v) => setTop("DisableDebugEvents", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Rcon and API">
        <div className="section-header">
          <div>
            <h2 className="section-title">4. RCON &amp; HTTP API</h2>
            <p className="section-subtitle">Remote console administration and metrics API</p>
          </div>
        </div>
        <div className="field-grid-2">
          <BooleanField
            label="Enable RCON"
            fieldKey="Rcon.Enabled"
            checked={readBool(rconObj, "Enabled", false)}
            onChange={(v) => setNested("Rcon", "Enabled", v)}
          />
          <BooleanField
            label="Enable HTTP API"
            fieldKey="API.Enabled"
            checked={readBool(apiObj, "Enabled", false)}
            onChange={(v) => setNested("API", "Enabled", v)}
          />
          <NumberField
            label="RCON Port"
            fieldKey="Rcon.Port"
            value={readNum(rconObj, "Port", 25575)}
            min={1}
            max={65535}
            integer
            issues={exactIssues(issues, ["Rcon", "Port"])}
            onChange={(v) => setNested("Rcon", "Port", v)}
          />
          <TextField
            label="RCON Password"
            fieldKey="Rcon.Password"
            value={readStr(rconObj, "Password", "")}
            onChange={(v) => setNested("Rcon", "Password", v)}
          />
        </div>
      </section>

      <section className="ledger-card" aria-label="Advanced and Other keys">
        <div className="section-header">
          <div>
            <h2 className="section-title">5. Advanced / Other Keys ({otherKeys.length})</h2>
            <p className="section-subtitle">
              Any additional keys preserved losslessly from the imported JSON file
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
