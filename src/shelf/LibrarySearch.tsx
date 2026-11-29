// Results of searching inside every book on the shelf, under the title matches.

import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { api } from "../api";
import { t } from "../i18n";
import { highlightMatches } from "../ui";
import { describeHit } from "./searchText";
import type { Book, IndexProgress, LibraryHits, Location } from "../types";
import { Cover } from "./BookCard";

/** Waits this long after typing before searching. */
const DEBOUNCE_MS = 250;

export default function LibrarySearch(props: {
  query: string;
  books: Book[];
  onOpen: (book: Book, location: Location) => void;
  onResults: (count: number) => void;
}) {
  const { query, onResults } = props;
  const [results, setResults] = useState<LibraryHits[]>([]);
  const [indexing, setIndexing] = useState<IndexProgress | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      onResults(0);
      return;
    }
    let alive = true;
    const timer = window.setTimeout(() => {
      api
        .searchLibrary(q)
        .then((r) => {
          if (!alive) return;
          setResults(r);
          onResults(r.length);
        })
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [query, onResults]);

  useEffect(() => {
    api
      .fulltextStatus()
      .then(setIndexing)
      .catch(() => {});
    const un = listen<IndexProgress | null>("fulltext-progress", (e) => setIndexing(e.payload));
    return () => {
      un.then((f) => f());
    };
  }, []);

  if (!query.trim()) return null;
  const shown = results.flatMap((r) => {
    const book = props.books.find((b) => b.id === r.bookId);
    return book ? [{ book, hits: r.hits }] : [];
  });
  return (
    <section id="library-search-results" className="mt-8 border-t border-[var(--line)] pt-4">
      {shown.length > 0 && (
        <h3 className="mb-3 text-[11px] font-semibold tracking-wide text-[var(--faint)] uppercase">{t("shelf.inBooks", { n: shown.length })}</h3>
      )}
      {indexing && (
        <div className="mb-3 text-xs text-[var(--muted)]">
          {t("shelf.indexing", { done: indexing.done, total: indexing.total })}{" "}
          <button
            className="d-link d-link-primary"
            onClick={() => {
              api.stopIndexing().catch(() => {});
              setIndexing(null);
            }}
          >
            {t("common.stop")}
          </button>
        </div>
      )}
      {shown.map(({ book, hits }) => (
        <div key={book.id} className="mb-4 flex gap-3">
          <div className="book3d flat w-10 shrink-0 self-start">
            <div className="book3d-face">
              <Cover book={book} small />
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="mb-1 text-[13px] font-semibold">{book.title}</div>
            {hits.map((h, i) => (
              <button
                key={i}
                className="tw flex flex-col gap-0.5 rounded-lg px-2 py-1.5 text-left text-[13px] leading-relaxed hover:bg-[var(--hover)] [&_mark]:rounded-sm [&_mark]:bg-[var(--accent-soft)] [&_mark]:text-inherit"
                onClick={() => props.onOpen(book, h.location)}
              >
                <span className="text-xs text-[var(--muted)]">{describeHit(h)}</span>
                <span>{highlightMatches(h.snippet, query)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
