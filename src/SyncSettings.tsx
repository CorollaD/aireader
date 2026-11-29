// The Sync tab of the Settings dialog: where to sync, and how the last sync went.

import { useCallback, useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { api, errorText } from "./api";
import { formatDateTime, t } from "./i18n";
import type { ServerInfo, SyncConfig, SyncStatus } from "./types";
import { BTN, BTN_PRIMARY, FIELD, HINT, INPUT } from "./tw";

const BLANK: SyncConfig = { backend: "", url: "", username: "", folder: "", files: false };

export default function SyncSettings(props: { onDirtyChange?: (dirty: boolean) => void } = {}) {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [form, setForm] = useState<SyncConfig>(BLANK);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  // What the AiReader server at the typed address allows; null while unknown.
  const [info, setInfo] = useState<ServerInfo | null>(null);
  // Signing in to an account, or creating one first.
  const [registering, setRegistering] = useState(false);
  const [confirm, setConfirm] = useState("");

  const reload = useCallback(() => {
    api
      .syncStatus()
      .then(setStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .syncStatus()
      .then((s) => {
        setStatus(s);
        setForm(s.config);
      })
      .catch(() => {});
    const un = listen("sync-status", reload);
    return () => {
      un.then((f) => f());
    };
  }, [reload]);

  const serverUrl = form.backend === "server" ? form.url.trim() : "";
  useEffect(() => {
    setInfo(null);
    if (!/^https?:\/\/./.test(serverUrl)) return;
    const timer = window.setTimeout(() => {
      api
        .syncServerInfo(serverUrl)
        .then(setInfo)
        .catch(() => setInfo(null));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [serverUrl]);

  const patch = (p: Partial<SyncConfig>) => {
    setForm((f) => ({ ...f, ...p }));
    setMessage(null);
  };
  const cleaned = (): SyncConfig => ({ ...form, url: form.url.trim(), username: form.username.trim() });
  const typed = () => password || null;

  const run = async (work: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await work();
      if (text) setMessage({ ok: true, text });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const test = () =>
    run(async () => {
      await api.syncTest(cleaned(), typed());
      return t("sync.testOk");
    });

  const save = () =>
    run(async () => {
      setStatus(await api.syncSave(cleaned(), typed()));
      setPassword("");
      if (!form.backend) return t("sync.saved");
      await api.syncNow(false);
      return t("sync.done");
    });

  const syncNow = () =>
    run(async () => {
      await api.syncNow(false);
      return t("sync.done");
    });

  const signIn = (register: boolean) =>
    run(async () => {
      const next = await api.syncServerSignIn(cleaned(), password, register);
      setStatus(next);
      setForm(next.config);
      setPassword("");
      setConfirm("");
      setRegistering(false);
      await api.syncNow(false);
      return t("sync.done");
    });

  const signOut = () =>
    run(async () => {
      const next = await api.syncServerSignOut();
      setStatus(next);
      setForm(next.config);
      return t("sync.signedOut");
    });

  const chooseFolder = async () => {
    const folder = await openDialog({ directory: true });
    if (typeof folder === "string") patch({ folder });
  };

  const changed = status ? JSON.stringify(status.config) !== JSON.stringify(cleaned()) || password !== "" : false;
  const { onDirtyChange } = props;
  useEffect(() => {
    onDirtyChange?.(changed);
  }, [changed, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  if (!status) return null;
  const saved = status.config;
  const samePassword = status.hasPassword && saved.url === form.url.trim() && saved.username === form.username.trim();
  // Signed in to the server this form shows: then only the options can change.
  const signedIn = form.backend === "server" && status.signedIn && saved.backend === "server";
  const ready =
    form.backend === "server" ? signedIn : form.backend === "webdav" ? form.url.trim() !== "" : form.backend === "folder" ? form.folder !== "" : false;
  const canSignIn = form.url.trim() !== "" && form.username.trim() !== "" && password !== "";
  const minPassword = info?.minPassword ?? 8;
  // Why the new account can't be created yet, if it can't.
  const registerProblem = !registering
    ? null
    : info && !info.registration
      ? t("sync.registrationClosedHint")
      : password && [...password].length < minPassword
        ? t("sync.passwordTooShort", { n: minPassword })
        : confirm && confirm !== password
          ? t("sync.passwordMismatch")
          : null;
  const canSubmit = canSignIn && (!registering || (!registerProblem && confirm === password));
  const backends = [
    ["", t("sync.off")],
    ["server", t("sync.server")],
    ["webdav", "WebDAV"],
    ["folder", t("sync.folder")],
  ];

  return (
    <>
      <div className="panel-section">
        <div className="panel-label">{t("sync.service")}</div>
        <div className="segmented">
          {backends.map(([value, label]) => (
            <button key={value} className={form.backend === value ? "on" : ""} onClick={() => patch({ backend: value })}>
              {label}
            </button>
          ))}
        </div>
        <p className="muted small hint">{t("sync.intro")}</p>
      </div>

      {form.backend === "server" && signedIn && (
        <div className="panel-section">
          <div className="signed-in">
            <div className="grow">
              <div>{t("sync.signedInAs", { name: saved.username })}</div>
              <div className="muted small ellipsis">{saved.url}</div>
            </div>
            <button className={BTN} disabled={busy} onClick={signOut}>
              {t("sync.signOut")}
            </button>
          </div>
        </div>
      )}

      {form.backend === "server" && !signedIn && (
        <div className="panel-section">
          <label className={FIELD}>
            <span>{t("sync.url")}</span>
            <input className={INPUT} value={form.url} placeholder="https://sync.example.com" onChange={(e) => patch({ url: e.target.value })} />
          </label>
          <div className="segmented account-mode" role="group">
            <button aria-pressed={!registering} className={registering ? "" : "on"} onClick={() => (setRegistering(false), setMessage(null))}>
              {t("sync.signIn")}
            </button>
            <button aria-pressed={registering} className={registering ? "on" : ""} onClick={() => (setRegistering(true), setMessage(null))}>
              {t("sync.register")}
            </button>
          </div>
          <label className={FIELD}>
            <span>{t("sync.username")}</span>
            <input className={INPUT} value={form.username} autoComplete="username" onChange={(e) => patch({ username: e.target.value })} />
          </label>
          <label className={FIELD}>
            <span>{t("sync.password")}</span>
            <input
              className={INPUT}
              type="password"
              value={password}
              autoComplete={registering ? "new-password" : "current-password"}
              onChange={(e) => (setPassword(e.target.value), setMessage(null))}
              onKeyDown={(e) => e.key === "Enter" && canSubmit && !busy && signIn(registering)}
            />
          </label>
          {registering && (
            <label className={FIELD}>
              <span>{t("sync.confirmPassword")}</span>
              <input
                className={INPUT}
                type="password"
                value={confirm}
                autoComplete="new-password"
                onChange={(e) => (setConfirm(e.target.value), setMessage(null))}
                onKeyDown={(e) => e.key === "Enter" && canSubmit && !busy && signIn(true)}
              />
            </label>
          )}
          {registerProblem && <p className="error small">{registerProblem}</p>}
          <p className={HINT}>{t("sync.serverHint")}</p>
          <p className={HINT}>{t("sync.serverPasswordHint")}</p>
          {form.url.trim().startsWith("http://") && <p className="error small">{t("sync.insecure")}</p>}
          <div className="mt-3 flex items-center gap-2">
            <button className={BTN_PRIMARY} disabled={busy || !canSubmit} onClick={() => signIn(registering)}>
              {registering ? t("sync.registerAndSignIn") : t("sync.signIn")}
            </button>
          </div>
          {message && <p className={`mt-2 text-xs ${message.ok ? "ok-text" : "error"}`}>{message.text}</p>}
        </div>
      )}

      {form.backend === "webdav" && (
        <div className="panel-section">
          <label className={FIELD}>
            <span>{t("sync.url")}</span>
            <input className={INPUT} value={form.url} placeholder="https://dav.jianguoyun.com/dav/" onChange={(e) => patch({ url: e.target.value })} />
          </label>
          <label className={FIELD}>
            <span>{t("sync.username")}</span>
            <input className={INPUT} value={form.username} autoComplete="off" onChange={(e) => patch({ username: e.target.value })} />
          </label>
          <label className={FIELD}>
            <span>{t("sync.password")}</span>
            <input
              className={INPUT}
              type="password"
              value={password}
              autoComplete="off"
              placeholder={samePassword ? t("sync.passwordSaved") : ""}
              onChange={(e) => (setPassword(e.target.value), setMessage(null))}
            />
          </label>
          <p className={HINT}>{t("sync.passwordHint")}</p>
          {form.url.trim().startsWith("http://") && <p className="error small">{t("sync.insecure")}</p>}
        </div>
      )}

      {form.backend === "folder" && (
        <div className="panel-section">
          <div className="panel-label">{t("sync.chosenFolder")}</div>
          <div className="flex items-center gap-2">
            <span className="ellipsis grow text-xs text-[var(--muted)]">{form.folder || t("sync.noFolder")}</span>
            <button className={BTN} onClick={chooseFolder}>
              {t("sync.chooseFolder")}
            </button>
          </div>
          <p className={HINT}>{t("sync.folderHint")}</p>
        </div>
      )}

      {form.backend && (form.backend !== "server" || signedIn) && (
        <div className="panel-section">
          <label className="flex cursor-pointer items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              className="d-toggle d-toggle-primary d-toggle-sm"
              checked={form.files}
              onChange={(e) => patch({ files: e.target.checked })}
            />
            <span>{t("sync.files")}</span>
          </label>
          <p className={HINT}>{t("sync.filesHint")}</p>
          <p className={HINT}>{t("sync.notes")}</p>
        </div>
      )}

      <div
        className="sticky bottom-0 -mx-1 mt-4 border-t border-[var(--line)] bg-[var(--surface)]/95 px-1 pt-3 pb-1 backdrop-blur-sm"
        hidden={form.backend === "server" && !signedIn}
      >
        <div className="flex flex-wrap items-center gap-2">
          {form.backend && (
            <button className={BTN} disabled={busy || !ready} onClick={test}>
              {t("sync.test")}
            </button>
          )}
          <button className={BTN_PRIMARY} disabled={busy || !changed || (!!form.backend && !ready)} onClick={save}>
            {t("common.save")}
          </button>
          {saved.backend && !changed && (
            <button className={BTN} disabled={busy || status.running} onClick={syncNow}>
              {t("sync.now")}
            </button>
          )}
          {changed && <span className="ml-auto text-xs font-medium text-[var(--warn)]">{t("settings.unsaved")}</span>}
        </div>
        {saved.backend && (
          <p className={HINT}>
            {status.running ? t("sync.running") : status.lastSync ? t("sync.last", { time: formatDateTime(status.lastSync) }) : t("sync.never")}
          </p>
        )}
        {message && <p className={`mt-1.5 text-xs ${message.ok ? "ok-text" : "error"}`}>{message.text}</p>}
        {!message && status.error && <p className="error small mt-1.5">{status.error}</p>}
      </div>
    </>
  );
}
