// Exporting highlights, notes and bookmarks: of one book from the reader, or of every book from
// Settings.

import { useState } from "react";
import { api, errorText, type NotesFormat } from "./api";
import { t, type MessageKey } from "./i18n";
import { Select } from "./Select";
import { BTN_PRIMARY, HINT } from "./tw";

const FORMATS: { key: NotesFormat; label: MessageKey; hint: MessageKey }[] = [
  { key: "markdown", label: "export.markdown", hint: "export.markdownHint" },
  { key: "obsidian", label: "export.obsidian", hint: "export.obsidianHint" },
  { key: "csv", label: "export.csv", hint: "export.csvHint" },
  { key: "json", label: "export.json", hint: "export.jsonHint" },
];

/** `bookId` limits the export to that book; `onDone` receives the path written. */
export default function ExportNotes(props: { bookId?: string; onDone?: (path: string) => void }) {
  const [format, setFormat] = useState<NotesFormat>("markdown");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const path = await api.exportNotes(props.bookId ?? null, format);
      if (path) {
        setMessage({ ok: true, text: t("reader.exported", { path }) });
        props.onDone?.(path);
      }
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="export-notes">
      <div className="flex items-center gap-2">
        <Select value={format} label={t("export.format")} options={FORMATS.map((f) => ({ value: f.key, label: t(f.label) }))} onChange={setFormat} />
        <button className={BTN_PRIMARY} disabled={busy} onClick={run}>
          {busy ? t("export.exporting") : t("side.export")}
        </button>
      </div>
      <p className={HINT}>{t(FORMATS.find((f) => f.key === format)!.hint)}</p>
      {message && <p className={`mt-1.5 text-xs ${message.ok ? "ok-text" : "error"}`}>{message.text}</p>}
    </div>
  );
}
