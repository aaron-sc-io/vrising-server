import { useRef, useState } from "react"
import { configFileName } from "../domain/io"
import type { ConfigDoc, ConfigKind, Issue } from "../domain/types"
import { validateDoc } from "../domain/validation"
import { IssueCountBadges } from "./fields"

type SidebarProps = {
  readonly docs: readonly ConfigDoc[]
  readonly activeIndex: number
  readonly extraIssuesByDocId: { readonly [docId: string]: readonly Issue[] }
  readonly importProblems: readonly string[] | null
  readonly onSelectDoc: (index: number) => void
  readonly onNewDoc: (kind: ConfigKind) => void
  readonly onDuplicateDoc: (index: number) => void
  readonly onDeleteDoc: (index: number) => void
  readonly onImportText: (text: string, filename?: string) => void
  readonly onDismissImportProblems: () => void
}

export const Sidebar = ({
  docs,
  activeIndex,
  extraIssuesByDocId,
  importProblems,
  onSelectDoc,
  onNewDoc,
  onDuplicateDoc,
  onDeleteDoc,
  onImportText,
  onDismissImportProblems,
}: SidebarProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null)

  const readImportedFile = async (file: File) => {
    const text = await file.text()
    onImportText(text, file.name)
  }

  return (
    <aside className="sidebar-panel" aria-label="Config library">
      <div className="sidebar-section-header">
        <h2 className="sidebar-heading">Config Library ({docs.length})</h2>
      </div>

      <div className="sidebar-btn-row">
        <button type="button" className="btn btn-primary" onClick={() => onNewDoc("game")}>
          + New Game
        </button>
        <button type="button" className="btn btn-primary" onClick={() => onNewDoc("host")}>
          + New Host
        </button>
      </div>

      <button type="button" className="btn btn-dark" onClick={() => fileInputRef.current?.click()}>
        Import JSON file
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Import settings JSON file"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file !== undefined) {
            void readImportedFile(file)
            e.target.value = ""
          }
        }}
      />

      <section
        aria-label="Drop settings JSON file here to import"
        className={`dropzone ${dragActive ? "drag-active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragActive(false)
          const file = e.dataTransfer.files[0]
          if (file !== undefined) {
            void readImportedFile(file)
          }
        }}
      >
        Drop <code>ServerGameSettings.json</code> or <code>ServerHostSettings.json</code> here
      </section>

      {importProblems !== null && (
        <div className="error-banner" role="alert">
          <div className="error-banner-header">
            <span>Import failed</span>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              aria-label="Dismiss import error"
              onClick={onDismissImportProblems}
            >
              Dismiss
            </button>
          </div>
          <ul className="error-banner-list">
            {importProblems.map((prob) => (
              <li key={prob}>{prob}</li>
            ))}
          </ul>
        </div>
      )}

      <ul className="set-list" aria-label="Saved server configs">
        {docs.map((doc, idx) => {
          const isSelected = idx === activeIndex
          const extra = extraIssuesByDocId[doc.id] ?? []
          const issues = [...validateDoc(doc), ...extra]
          const isConfirmingDelete = confirmDeleteIdx === idx
          return (
            <li
              key={doc.id}
              className={`set-card ${isSelected ? "active" : ""}`}
              onClick={() => onSelectDoc(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onSelectDoc(idx)
                }
              }}
            >
              <div className="set-card-top">
                <span className="set-card-name">{doc.title.trim() !== "" ? doc.title : "(Untitled)"}</span>
                <IssueCountBadges issues={issues} />
              </div>
              <div className="set-card-meta">
                <span className="badge badge-kind">{doc.kind === "game" ? "GAME" : "HOST"}</span>
                <span>{configFileName(doc.kind)}</span>
              </div>
              <div className="set-card-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-dark"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDuplicateDoc(idx)
                  }}
                  title="Duplicate this config"
                >
                  Duplicate
                </button>
                {!isConfirmingDelete ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-dark"
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfirmDeleteIdx(idx)
                    }}
                    title="Delete this config"
                  >
                    Delete
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={(e) => {
                        e.stopPropagation()
                        setConfirmDeleteIdx(null)
                        onDeleteDoc(idx)
                      }}
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-dark"
                      onClick={(e) => {
                        e.stopPropagation()
                        setConfirmDeleteIdx(null)
                      }}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
