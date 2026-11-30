// "Reading now": the books in progress, most recent first, larger than the grid below, with a
// button to pick each up where it was left.

import { formatDuration, t } from "../i18n";
import { mobile } from "../platform";
import type { Book } from "../types";
import { BTN_PRIMARY } from "../tw";
import { Cover, percent } from "./BookCard";

/** At most this many books (one on phones). */
const SHOWN = mobile ? 1 : 3;

/** Books started and not finished, latest read first. */
export function inProgress(books: Book[]): Book[] {
  return books
    .filter((b) => b.lastRead && b.progress > 0 && b.progress < 1 && !(b.missing && !b.synced))
    .sort((a, b) => (b.lastRead ?? 0) - (a.lastRead ?? 0))
    .slice(0, SHOWN);
}

export default function ContinueReading(props: { books: Book[]; onOpen: (book: Book) => void }) {
  if (props.books.length === 0) return null;
  return (
    <section className="mb-10" aria-labelledby="reading-now">
      <h2 id="reading-now" className="mb-4 text-[17px] font-semibold">
        {t("shelf.readingNow")}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-x-10 gap-y-6">
        {props.books.map((b) => (
          <div key={b.id} className="flex items-center gap-5">
            <button className="book-tile tw w-[104px] shrink-0 cursor-pointer" aria-label={b.title} onClick={() => props.onOpen(b)}>
              <div className="book3d">
                <div className="book3d-face">
                  <Cover book={b} />
                </div>
              </div>
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="line-clamp-2 text-[15px] leading-snug font-semibold">{b.title}</div>
              <div className="truncate text-[13px] text-[var(--muted)]">{b.author ?? t("common.unknownAuthor")}</div>
              <div className="mt-1 flex items-center gap-2.5">
                <progress
                  className="d-progress d-progress-primary h-1 w-28"
                  value={b.progress}
                  max={1}
                  aria-label={t("book.readPercent", { p: percent(b.progress) })}
                />
                <span className="text-xs text-[var(--muted)] tabular-nums">{percent(b.progress)}</span>
              </div>
              {b.readSeconds > 0 && <div className="text-xs text-[var(--faint)]">{t("book.readTime", { time: formatDuration(b.readSeconds) })}</div>}
              <button className={`${BTN_PRIMARY} mt-1.5 self-start`} onClick={() => props.onOpen(b)}>
                {t("shelf.continueReading")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
