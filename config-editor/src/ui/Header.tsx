import { useState } from "react"
import { configFileName, serializeConfig } from "../domain/io"
import type { ConfigDoc, Issue } from "../domain/types"
import { hasErrors } from "../domain/validation"

type HeaderProps = {
  readonly doc: ConfigDoc
  readonly issues: readonly Issue[]
}

export const Header = ({ doc, issues }: HeaderProps) => {
  const [copied, setCopied] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  const errorCount = issues.filter((i) => i.severity === "error").length
  const warningCount = issues.filter((i) => i.severity === "warning").length
  const blocked = hasErrors(issues)
  const fileName = configFileName(doc.kind)

  const handleDownload = () => {
    if (blocked) return
    const text = serializeConfig(doc)
    const blob = new Blob([text], { type: "application/json;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  const handleCopy = async () => {
    const text = serializeConfig(doc)
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const downloadTooltip = blocked
    ? `Cannot export: fix ${String(errorCount)} validation ${errorCount === 1 ? "error" : "errors"} first.`
    : `Download ${fileName}`

  return (
    <>
      <header className="app-header">
        <div className="brand-group">
          <div className="brand-crest" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <title>V Rising Config Forge crest</title>
              <path d="M12 2L6 9l6 13 6-13-6-7z" />
              <path d="M6 9h12" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">V Rising Config Forge</h1>
            <p className="brand-subtitle">
              Import, edit, and export ServerGameSettings.json &amp; ServerHostSettings.json
            </p>
          </div>
        </div>

        <div className="header-actions">
          <span
            className={`badge ${errorCount > 0 ? "badge-error" : warningCount > 0 ? "badge-warning" : "badge-ok"}`}
          >
            {errorCount > 0
              ? `${String(errorCount)} ${errorCount === 1 ? "error" : "errors"}`
              : warningCount > 0
                ? `Valid (${String(warningCount)} ${warningCount === 1 ? "warning" : "warnings"})`
                : "Config valid"}
          </span>

          <button type="button" className="btn btn-dark" onClick={() => setHelpOpen(true)}>
            How to apply
          </button>

          <button type="button" className="btn btn-dark" onClick={handleCopy}>
            {copied ? "Copied JSON!" : "Copy JSON"}
          </button>

          <span title={downloadTooltip}>
            <button
              type="button"
              className="btn btn-gold"
              disabled={blocked}
              title={downloadTooltip}
              onClick={handleDownload}
            >
              Download {fileName}
            </button>
          </span>
        </div>
      </header>

      {helpOpen && (
        <div className="modal-backdrop">
          <div className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="help-modal-title">
            <div className="section-header">
              <h2 id="help-modal-title" className="section-title">
                How to apply your V Rising server settings
              </h2>
              <button type="button" className="btn btn-sm" onClick={() => setHelpOpen(false)}>
                Close
              </button>
            </div>
            <ul className="modal-list">
              <li>
                <strong>1. Export your configuration:</strong> Click <strong>Download {fileName}</strong> once
                all red validation errors are resolved (yellow warnings are non-blocking).
              </li>
              <li>
                <strong>2. Place in your server settings directory:</strong> Put{" "}
                <code>ServerGameSettings.json</code> and/or <code>ServerHostSettings.json</code> into{" "}
                <code>persistentdata/Settings/</code> on the server (or upload via the web admin panel at{" "}
                <code>:8080</code>).
              </li>
              <li>
                <strong>3. Restart the server:</strong> Restart the V Rising server container so it loads the
                updated JSON files.
              </li>
              <li>
                <strong>Important Docker Compose Override Note:</strong> This project&apos;s{" "}
                <code>docker-compose.yml</code> sets <code>GAME_SETTINGS_*</code> and{" "}
                <code>HOST_SETTINGS_*</code> environment variables which the <code>trueosiris/vrising</code>{" "}
                container re-applies on every start, overriding those keys in the JSON file. Currently set in{" "}
                <code>docker-compose.yml</code>: <code>GameModeType=PvE</code>,{" "}
                <code>TeleportBoundItems=false</code>, and the <code>HOST_SETTINGS_*</code> variables (
                <code>ListOnSteam</code>, <code>ListOnEOS</code>, <code>Rcon__Enabled</code>,{" "}
                <code>Rcon__Password</code>, <code>MaxConnectedUsers</code>, <code>MaxConnectedAdmins</code>,{" "}
                <code>Password</code>). Update or remove those env vars in <code>docker-compose.yml</code> if
                you want the JSON file values to take precedence for those specific keys.
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
