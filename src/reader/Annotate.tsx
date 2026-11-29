// Floating toolbars for a text selection and for an existing highlight, and the note editor.

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "../ui";
import { BTN, BTN_PRIMARY, TEXTAREA } from "../tw";
import type { HighlightColor } from "../types";
import { t } from "../i18n";
import { MOD } from "./shortcuts";
import { Icon, type IconName } from "../icons";

export const COLORS: HighlightColor[] = ["yellow", "green", "blue", "pink", "purple"];

/** Positions a toolbar above `rect` (or below it near the top), clamped inside the viewport. */
function placement(rect: DOMRect, width: number, height: number): React.CSSProperties {
  const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));
  const above = rect.top - height - 10;
  const below = rect.bottom + 10;
  const top = above >= 56 ? above : below + height <= window.innerHeight - 12 ? below : Math.max(56, Math.min(window.innerHeight - height - 12, above));
  return { left, top };
}

/** Buttons keep the text selection alive by not taking focus on mousedown. */
const keepSelection = (e: React.MouseEvent) => e.preventDefault();

export interface ToolbarAction {
  label: string;
  title?: string;
  icon?: IconName;
  run: () => void;
}

export function SelectionToolbar(props: {
  rect: DOMRect;
  current?: HighlightColor;
  /** Without these (PDF text), the toolbar offers only copy and extra actions. */
  onColor?: (color: HighlightColor) => void;
  onNote?: () => void;
  onCopy: () => void;
  onRemove?: () => void;
  /** More actions after the built-in ones (e.g. AI). */
  extra?: ToolbarAction[];
}) {
  const el = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 300, height: 42 });
  const hasColor = !!props.onColor;
  const hasRemove = !!props.onRemove;
  const extraCount = props.extra?.length ?? 0;
  // Centre on the selection using the toolbar's real size (it may wrap on narrow windows).
  useLayoutEffect(() => {
    if (el.current) setSize({ width: el.current.offsetWidth, height: el.current.offsetHeight });
  }, [extraCount, hasColor, hasRemove]);
  return (
    <div
      ref={el}
      className="float-toolbar"
      style={placement(props.rect, size.width, size.height)}
      onMouseDown={keepSelection}
      onClick={(e) => e.stopPropagation()}
    >
      {props.onColor &&
        COLORS.map((c) => (
          <button
            key={c}
            className={`color-dot hl-${c}${props.current === c ? " on" : ""}`}
            title={t("annotate.highlight", { color: t(`color.${c}`) })}
            aria-label={t("annotate.highlight", { color: t(`color.${c}`) })}
            onClick={() => props.onColor?.(c)}
          />
        ))}
      {props.onColor && <span className="sep" />}
      {props.onNote && <button onClick={props.onNote}>{t("annotate.note")}</button>}
      <button onClick={props.onCopy}>{t("common.copy")}</button>
      {props.onRemove && (
        <button className="danger" onClick={props.onRemove}>
          {t("common.delete")}
        </button>
      )}
      {props.extra && props.extra.length > 0 && (
        <span className="toolbar-ai">
          {props.extra.map((a) => (
            <button key={a.label} title={a.title} onClick={a.run}>
              {a.icon && <Icon name={a.icon} size={14} />}
              {a.label}
            </button>
          ))}
        </span>
      )}
    </div>
  );
}

export function NoteEditor(props: { quote: string; note: string; onSave: (note: string) => void; onClose: () => void; footer?: ReactNode }) {
  const [text, setText] = useState(props.note);
  return (
    <Modal
      title={t("annotate.note")}
      width={460}
      onClose={props.onClose}
      footer={
        <>
          <button className={BTN} onClick={props.onClose}>
            {t("common.cancel")}
          </button>
          <button
            className={BTN_PRIMARY}
            onClick={() => {
              props.onSave(text);
              props.onClose();
            }}
          >
            {t("common.save")}
          </button>
        </>
      }
    >
      <blockquote className="note-quote">{props.quote}</blockquote>
      <textarea
        className={`${TEXTAREA} min-h-[120px]`}
        autoFocus
        value={text}
        placeholder={t("annotate.notePlaceholder")}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            props.onSave(text);
            props.onClose();
          }
        }}
      />
      <div className="muted small mt-1">{t("annotate.saveHint", { key: MOD })}</div>
    </Modal>
  );
}
