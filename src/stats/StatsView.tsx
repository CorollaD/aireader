// Reading statistics: headline numbers, a calendar of the year and the year in review.

import { useEffect, useMemo, useRef, useState } from "react";
import { api, errorText } from "../api";
import { formatDate, formatDuration, language, t } from "../i18n";
import { Icon } from "../icons";
import type { ReadingReport } from "../types";
import { LEVELS, levelOf, localDay, weeksOf } from "./calendar";
import { Select } from "../Select";
import { dragRegion } from "../titlebar";
import { Group, LoadingView, Row, isTyping } from "../ui";

/** One figure as a row of a group: what it counts on the left, the number on the right. */
function Figure(props: { label: string; value: string }) {
  return (
    <Row label={props.label}>
      <span className="text-[15px] font-semibold tabular-nums">{props.value}</span>
    </Row>
  );
}

const hours = (seconds: number) => (seconds > 0 ? formatDuration(seconds) : "0");

/** One square per day, shaded by reading time. */
function Calendar({ year, report }: { year: number; report: ReadingReport }) {
  const [hover, setHover] = useState<{ day: string; left: number; top: number } | null>(null);
  const weeks = useMemo(() => weeksOf(year), [year]);
  const seconds = useMemo(() => new Map(report.days.map((d) => [d.day, d.seconds])), [report]);
  const scroller = useRef<HTMLDivElement>(null);
  // In a narrow window the recent weeks are the ones worth seeing first.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [year]);
  const monthName = (m: number) => new Date(year, m, 1).toLocaleDateString(language(), { month: "short" });
  const describe = (day: string) => {
    const s = seconds.get(day) ?? 0;
    return `${new Date(`${day}T00:00`).toLocaleDateString(language(), { dateStyle: "medium" })} · ${s > 0 ? formatDuration(s) : t("stats.noReading")}`;
  };
  return (
    <div className="calendar-wrap">
      <div
        ref={scroller}
        className="calendar"
        role="img"
        aria-label={t("stats.calendarLabel", { year, days: report.days.length })}
        onMouseLeave={() => setHover(null)}
      >
        {weeks.map((w, x) => (
          <div key={x} className="calendar-week">
            <span className="calendar-month">{w.month !== null ? monthName(w.month) : ""}</span>
            {w.days.map((day, y) =>
              day ? (
                <span
                  key={y}
                  className={`calendar-day level-${levelOf(seconds.get(day) ?? 0)}`}
                  onMouseEnter={(e) => {
                    const box = e.currentTarget.closest(".calendar-wrap")!.getBoundingClientRect();
                    const cell = e.currentTarget.getBoundingClientRect();
                    const raw = cell.left - box.left + cell.width / 2;
                    setHover({ day, left: Math.max(88, Math.min(box.width - 88, raw)), top: cell.top - box.top });
                  }}
                />
              ) : (
                <span key={y} className="calendar-day blank" />
              ),
            )}
          </div>
        ))}
      </div>
      {hover && (
        <div className="calendar-tip" style={{ left: hover.left, top: hover.top }}>
          {describe(hover.day)}
        </div>
      )}
      <div className="calendar-legend muted small">
        <span>{t("stats.less")}</span>
        {[0, ...LEVELS.map((_, i) => i + 1)].map((l) => (
          <span key={l} className={`calendar-day level-${l}`} title={l ? t("stats.fromMinutes", { n: LEVELS[l - 1] }) : t("stats.noReading")} />
        ))}
        <span>{t("stats.more")}</span>
      </div>
    </div>
  );
}

/** The same numbers as the calendar, for reading rather than looking. */
function MonthTable({ year, report }: { year: number; report: ReadingReport }) {
  const months = useMemo(() => {
    const totals = Array.from({ length: 12 }, () => ({ seconds: 0, days: 0 }));
    for (const d of report.days) {
      const m = totals[Number(d.day.slice(5, 7)) - 1];
      m.seconds += d.seconds;
      m.days += 1;
    }
    return totals;
  }, [report]);
  return (
    <details className="stats-table">
      <summary className="muted small">{t("stats.byMonth")}</summary>
      <table>
        <thead>
          <tr>
            <th>{t("stats.month")}</th>
            <th>{t("stats.time")}</th>
            <th>{t("stats.activeDays")}</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m, i) => (
            <tr key={i}>
              <td>{new Date(year, i, 1).toLocaleDateString(language(), { month: "long" })}</td>
              <td>{hours(m.seconds)}</td>
              <td>{m.days}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export default function StatsView(props: { onBack: () => void; onOpen: (bookId: string) => void }) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [report, setReport] = useState<ReadingReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { onBack } = props;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || isTyping(e) || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  useEffect(() => {
    let alive = true;
    setReport(null);
    api.readingReport(localDay(), year).then(
      (r) => alive && setReport(r),
      (e) => alive && setError(errorText(e)),
    );
    return () => {
      alive = false;
    };
  }, [year]);

  const years = report ? [...new Set([new Date().getFullYear(), ...report.years])].sort((a, b) => b - a) : [year];
  const top = report?.books[0]?.seconds ?? 0;
  return (
    <div className="review-view">
      <header className="review-head" {...dragRegion}>
        <button className="icon-button wide" onClick={props.onBack} title={`${t("reader.backToShelf")} (Esc)`}>
          <Icon name="arrowLeft" size={15} /> {t("reader.shelf")}
        </button>
        <span className="review-title">{t("stats.title")}</span>
        <span className="spacer" />
        {years.length > 1 && (
          <Select
            ghost
            value={String(year)}
            label={t("stats.year")}
            options={years.map((y) => ({ value: String(y), label: String(y) }))}
            onChange={(y) => setYear(Number(y))}
          />
        )}
      </header>
      {error && <div className="center-msg error">{error}</div>}
      {!report && !error && <LoadingView label={t("common.loading")} />}
      {report && (
        <div className="stats-page">
          <div className="grid gap-x-6 sm:grid-cols-2">
            <Group>
              <Figure label={t("stats.streak")} value={t("stats.days", { n: report.streak })} />
              <Figure label={t("stats.today")} value={hours(report.today)} />
              <Figure label={t("stats.week")} value={hours(report.last7Days)} />
            </Group>
            <Group>
              <Figure label={t("stats.month30")} value={hours(report.last30Days)} />
              <Figure label={t("stats.lifetime")} value={hours(report.lifetimeSeconds)} />
            </Group>
          </div>

          <section>
            <h3>{t("stats.calendar", { year })}</h3>
            <Calendar year={year} report={report} />
            <MonthTable year={year} report={report} />
            {report.years.length === 0 && <p className="muted small">{t("stats.startsNow")}</p>}
          </section>

          <section>
            <h3>{t("stats.yearReview", { year })}</h3>
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Group>
                <Figure label={t("stats.yearTime")} value={hours(report.yearSeconds)} />
                <Figure label={t("stats.activeDays")} value={String(report.days.length)} />
                <Figure label={t("stats.longest")} value={t("stats.days", { n: report.longestStreak })} />
              </Group>
              <Group>
                <Figure label={t("stats.finishedCount")} value={String(report.finished.length)} />
                <Figure label={t("stats.highlights")} value={String(report.highlights)} />
                <Figure label={t("stats.reviews")} value={String(report.cardsReviewed)} />
              </Group>
            </div>
          </section>

          {report.books.length > 0 && (
            <section>
              <h3>{t("stats.topBooks")}</h3>
              <div className="stat-bars">
                {report.books.map((b) => (
                  <button key={b.bookId} className="stat-bar" onClick={() => props.onOpen(b.bookId)} title={b.title}>
                    <span className="ellipsis">{b.title}</span>
                    <span className="stat-track">
                      <span style={{ width: `${(b.seconds / top) * 100}%` }} />
                    </span>
                    <span className="stat-amount">{formatDuration(b.seconds)}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {report.finished.length > 0 && (
            <section>
              <h3>{t("stats.finished")}</h3>
              {report.finished.map((b) => (
                <button key={b.id} className="stat-finished" onClick={() => props.onOpen(b.id)}>
                  <span className="ellipsis">{b.title}</span>
                  <span className="muted small">{formatDate(b.finished)}</span>
                </button>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
