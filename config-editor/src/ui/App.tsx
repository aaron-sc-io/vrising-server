import { useEffect, useState } from "react"
import { cloneJsonRecord, createDefaultDoc, nextUniqueId } from "../domain/defaults"
import { type KeyValueStore, loadLibrary, parseConfigText, saveLibrary } from "../domain/io"
import type { ConfigDoc, ConfigKind, Issue, JsonRecord } from "../domain/types"
import { validateDoc } from "../domain/validation"
import { GameEditor } from "./GameEditor"
import { Header } from "./Header"
import { HostEditor } from "./HostEditor"
import { Sidebar } from "./Sidebar"

const createInitialLibrary = (): readonly ConfigDoc[] => {
  const gameDoc = createDefaultDoc("game", [], "ServerGameSettings")
  const hostDoc = createDefaultDoc("host", [gameDoc], "ServerHostSettings")
  return [gameDoc, hostDoc]
}

export const App = ({ storage }: { readonly storage?: KeyValueStore }) => {
  const store = storage ?? window.localStorage
  const [docs, setDocs] = useState<readonly ConfigDoc[]>(() => {
    const loaded = loadLibrary(store)
    return loaded.length > 0 ? loaded : createInitialLibrary()
  })
  const [activeIdx, setActiveIdx] = useState<number>(0)
  const [importProblems, setImportProblems] = useState<readonly string[] | null>(null)
  const [rawErrorsByDoc, setRawErrorsByDoc] = useState<{
    readonly [docId: string]: { readonly [keyName: string]: boolean }
  }>({})

  useEffect(() => {
    saveLibrary(store, docs)
  }, [docs, store])

  const currentDoc = docs[activeIdx] ?? docs[0] ?? createDefaultDoc("game")

  const extraIssuesByDocId: { [docId: string]: readonly Issue[] } = {}
  for (const [docId, keyMap] of Object.entries(rawErrorsByDoc)) {
    const docIssues: Issue[] = []
    for (const [keyName, hasErr] of Object.entries(keyMap)) {
      if (hasErr) {
        docIssues.push({
          severity: "error",
          path: [keyName],
          message: `Advanced JSON field "${keyName}" contains invalid JSON.`,
        })
      }
    }
    extraIssuesByDocId[docId] = docIssues
  }

  const currentIssues: readonly Issue[] = [
    ...validateDoc(currentDoc),
    ...(extraIssuesByDocId[currentDoc.id] ?? []),
  ]

  const updateCurrentDoc = (updater: (prev: ConfigDoc) => ConfigDoc) => {
    setDocs((prevDocs) => prevDocs.map((d, idx) => (idx === activeIdx ? updater(d) : d)))
  }

  const handleNewDoc = (kind: ConfigKind) => {
    const created = createDefaultDoc(kind, docs)
    setDocs((prev) => [...prev, created])
    setActiveIdx(docs.length)
  }

  const handleDuplicateDoc = (idx: number) => {
    const source = docs[idx]
    if (source === undefined) return
    const id = nextUniqueId(
      `${source.id}_copy`,
      docs.map((d) => d.id),
    )
    const copy: ConfigDoc = {
      id,
      title: `${source.title} (Copy)`.slice(0, 60),
      kind: source.kind,
      data: cloneJsonRecord(source.data),
    }
    const nextDocs = [...docs.slice(0, idx + 1), copy, ...docs.slice(idx + 1)]
    setDocs(nextDocs)
    setActiveIdx(idx + 1)
  }

  const handleDeleteDoc = (idx: number) => {
    if (docs.length <= 1) {
      const replacement = createDefaultDoc("game", [], "ServerGameSettings")
      setDocs([replacement])
      setActiveIdx(0)
      return
    }
    const nextDocs = docs.filter((_, i) => i !== idx)
    setDocs(nextDocs)
    setActiveIdx((prev) => Math.min(prev, nextDocs.length - 1))
  }

  const handleImportText = (text: string, filename?: string) => {
    const parsed = parseConfigText(text, docs, filename)
    if (!parsed.ok) {
      setImportProblems(parsed.problems)
      return
    }
    setImportProblems(null)
    setDocs((prev) => [...prev, parsed.doc])
    setActiveIdx(docs.length)
  }

  const handleRawKeyErrorChange = (keyName: string, hasError: boolean) => {
    setRawErrorsByDoc((prev) => ({
      ...prev,
      [currentDoc.id]: {
        ...(prev[currentDoc.id] ?? {}),
        [keyName]: hasError,
      },
    }))
  }

  return (
    <>
      <Header doc={currentDoc} issues={currentIssues} />

      <div className="app-workspace">
        <Sidebar
          docs={docs}
          activeIndex={activeIdx}
          extraIssuesByDocId={extraIssuesByDocId}
          importProblems={importProblems}
          onSelectDoc={setActiveIdx}
          onNewDoc={handleNewDoc}
          onDuplicateDoc={handleDuplicateDoc}
          onDeleteDoc={handleDeleteDoc}
          onImportText={handleImportText}
          onDismissImportProblems={() => setImportProblems(null)}
        />

        <main className="editor-column" aria-label="Config editor">
          {currentDoc.kind === "game" ? (
            <GameEditor
              title={currentDoc.title}
              data={currentDoc.data}
              issues={currentIssues}
              onChangeTitle={(nextTitle) => updateCurrentDoc((d) => ({ ...d, title: nextTitle }))}
              onChangeData={(nextData: JsonRecord) => updateCurrentDoc((d) => ({ ...d, data: nextData }))}
              onRawKeyErrorChange={handleRawKeyErrorChange}
            />
          ) : (
            <HostEditor
              title={currentDoc.title}
              data={currentDoc.data}
              issues={currentIssues}
              onChangeTitle={(nextTitle) => updateCurrentDoc((d) => ({ ...d, title: nextTitle }))}
              onChangeData={(nextData: JsonRecord) => updateCurrentDoc((d) => ({ ...d, data: nextData }))}
              onRawKeyErrorChange={handleRawKeyErrorChange}
            />
          )}
        </main>
      </div>
    </>
  )
}
