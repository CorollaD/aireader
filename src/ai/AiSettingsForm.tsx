// The AI tab of the Settings dialog: service, model, key, endpoint and answer language.

import { useEffect, useState } from "react";
import { api, errorText } from "../api";
import { t } from "../i18n";
import type { AiConfig, AiStatus, EmbeddingConfig } from "../types";

/** Suggested embedding models; bge-m3 handles Chinese and other languages well. */
const EMBED_MODELS: Record<string, string[]> = {
  ollama: ["bge-m3", "nomic-embed-text", "mxbai-embed-large"],
  openai: ["text-embedding-3-small", "text-embedding-3-large"],
  custom: ["BAAI/bge-m3", "text-embedding-v3"],
};
import { ANSWER_LANGUAGES, PROVIDERS, baseUrlPlaceholder, presetOf, providerLabel } from "./presets";
import { Select } from "../Select";
import { BTN, BTN_PRIMARY, FIELD, HINT, INPUT } from "../tw";

export default function AiSettingsForm(props: { status: AiStatus; onSaved: (s: AiStatus) => void; onDirtyChange?: (dirty: boolean) => void }) {
  const [config, setConfig] = useState<AiConfig>(() => ({
    ...props.status.config,
    provider: props.status.config.provider || "anthropic",
    model: props.status.config.model || (presetOf("anthropic")?.models[0] ?? ""),
  }));
  // undefined: keep the stored key; "": remove it.
  const [apiKey, setApiKey] = useState<string | undefined>(undefined);
  const [hasKey, setHasKey] = useState(props.status.hasKey);
  const [savedProvider, setSavedProvider] = useState(props.status.config.provider);
  const [localModels, setLocalModels] = useState<string[]>([]);
  // undefined: keep the stored key; "": remove it.
  const [embedKey, setEmbedKey] = useState<string | undefined>(undefined);
  const [hasEmbedKey, setHasEmbedKey] = useState(props.status.hasEmbeddingKey);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const preset = presetOf(config.provider);
  const providerChanged = config.provider !== savedProvider;
  const models = [...new Set([...(preset?.models ?? []), ...localModels])];

  const loadLocal = () => {
    setMessage(null);
    api
      .aiListModels(config)
      .then((list) => {
        setLocalModels(list);
        if (list.length && !config.model) setConfig((c) => ({ ...c, model: list[0] }));
        setMessage(list.length ? { ok: true, text: t("ai.localFound", { n: list.length }) } : { ok: false, text: t("ai.localNone") });
      })
      .catch((e) => setMessage({ ok: false, text: errorText(e) }));
  };
  useEffect(() => {
    if (config.provider === "ollama") loadLocal();
    // Only when switching to Ollama.
  }, [config.provider]);

  const pickProvider = (id: string) => {
    const p = presetOf(id);
    setConfig((c) => ({ ...c, provider: id, model: p?.models[0] ?? "", baseUrl: null }));
    setApiKey(undefined);
    setLocalModels([]);
    setMessage(null);
    // Keys are stored per service; another service's key is unknown until saved.
    setHasKey(id === props.status.config.provider ? props.status.hasKey : false);
  };

  const save = async () => {
    const saved = await api.aiSetConfig(config, apiKey, embedKey);
    props.onSaved(saved);
    setHasKey(saved.hasKey);
    setHasEmbedKey(saved.hasEmbeddingKey);
    setEmbedKey(undefined);
    setSavedProvider(saved.config.provider);
    setApiKey(undefined);
    return saved;
  };

  const run = async (test: boolean) => {
    setBusy(true);
    setMessage(null);
    try {
      // The test runs against the saved settings.
      await save();
      const text = test ? t("ai.testOk", { reply: await api.aiTest() }) : t("ai.saved");
      setMessage({ ok: true, text });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const needsKey = preset?.needsKey ?? false;
  const needsUrl = config.provider === "custom";
  const embed = config.embedding;
  const setEmbed = (patch: Partial<EmbeddingConfig>) => setConfig((c) => ({ ...c, embedding: { ...c.embedding, ...patch } }));
  const embedOk = !embed.provider || (!!embed.model.trim() && (embed.provider !== "custom" || !!embed.baseUrl?.trim()));
  const canSave = !!config.provider && !!config.model.trim() && (!needsUrl || !!config.baseUrl?.trim()) && embedOk;
  const dirty =
    JSON.stringify(config) !==
      JSON.stringify({
        ...props.status.config,
        provider: props.status.config.provider || "anthropic",
        model: props.status.config.model || (presetOf("anthropic")?.models[0] ?? ""),
      }) ||
    apiKey !== undefined ||
    embedKey !== undefined;
  const { onDirtyChange } = props;
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  return (
    <div className="settings-form">
      <label className={FIELD}>
        <span>{t("ai.provider")}</span>
        <Select
          full
          value={config.provider}
          label={t("ai.provider")}
          options={PROVIDERS.map((p) => ({ value: p.id, label: providerLabel(p) }))}
          onChange={pickProvider}
        />
      </label>
      <div className={FIELD}>
        <span>{t("ai.model")}</span>
        <div className="flex items-center gap-2">
          <input
            className={`${INPUT} flex-1`}
            value={config.model}
            placeholder={t("ai.modelPlaceholder")}
            onChange={(e) => setConfig((c) => ({ ...c, model: e.target.value }))}
          />
          {config.provider === "ollama" && (
            <button className={BTN} onClick={loadLocal}>
              {t("common.refresh")}
            </button>
          )}
        </div>
        {models.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {models.map((m) => (
              <button
                key={m}
                type="button"
                className={`tw rounded-md border px-2 py-0.5 text-xs transition ${
                  config.model === m
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                    : "border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                }`}
                onClick={() => setConfig((c) => ({ ...c, model: m }))}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>
      {(needsKey || needsUrl) && (
        <label className={FIELD}>
          <span>
            {t("ai.apiKey")}
            {!needsKey && t("common.optional")}
            {hasKey && apiKey === undefined && !providerChanged && <span className="key-saved">{t("ai.keySaved")}</span>}
          </span>
          <div className="flex items-center gap-2">
            <input
              className={`${INPUT} flex-1`}
              type="password"
              autoComplete="off"
              value={apiKey ?? ""}
              placeholder={hasKey && !providerChanged ? t("ai.keyKeep") : (preset?.keyHint ?? "")}
              onChange={(e) => setApiKey(e.target.value)}
            />
            {hasKey && !providerChanged && (
              <button className={BTN} onClick={() => (setApiKey(""), setHasKey(false))} title={t("ai.keyClear")}>
                {t("common.clear")}
              </button>
            )}
          </div>
        </label>
      )}
      {(needsUrl || preset?.local || config.baseUrl) && (
        <label className={FIELD}>
          <span>
            {t("ai.baseUrl")}
            {!needsUrl && t("common.optional")}
          </span>
          <input
            className={INPUT}
            value={config.baseUrl ?? ""}
            placeholder={baseUrlPlaceholder(preset)}
            onChange={(e) => setConfig((c) => ({ ...c, baseUrl: e.target.value || null }))}
          />
        </label>
      )}
      <label className={FIELD}>
        <span>{t("ai.language")}</span>
        <Select
          full
          value={config.language}
          label={t("ai.language")}
          options={[...new Set([...ANSWER_LANGUAGES, config.language])].map((l) => ({ value: l, label: l === "auto" ? t("ai.languageAuto") : l }))}
          onChange={(language) => setConfig((c) => ({ ...c, language }))}
        />
      </label>
      <p className={HINT}>{preset?.local ? t("ai.localNote") : t("ai.cloudNote")}</p>

      <div className="panel-heading">{t("ai.embedTitle")}</div>
      <p className={`${HINT} mb-3`}>{t("ai.embedHint")}</p>
      <label className={FIELD}>
        <span>{t("ai.provider")}</span>
        <Select
          full
          value={embed.provider}
          label={t("ai.provider")}
          options={[
            { value: "", label: t("ai.embedNone") },
            { value: "ollama", label: t("ai.local", { name: "Ollama" }) },
            { value: "openai", label: "OpenAI" },
            { value: "custom", label: t("ai.custom") },
          ]}
          onChange={(provider) => {
            setEmbed({ provider, model: EMBED_MODELS[provider]?.[0] ?? "", baseUrl: null });
            setEmbedKey(undefined);
          }}
        />
      </label>
      {embed.provider && (
        <>
          <div className={FIELD}>
            <span>{t("ai.model")}</span>
            <input className={INPUT} value={embed.model} placeholder={t("ai.modelPlaceholder")} onChange={(e) => setEmbed({ model: e.target.value })} />
            {(EMBED_MODELS[embed.provider] ?? []).length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {(EMBED_MODELS[embed.provider] ?? []).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`tw rounded-md border px-2 py-0.5 text-xs transition ${
                      embed.model === m
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                        : "border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                    }`}
                    onClick={() => setEmbed({ model: m })}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
          {embed.provider !== "openai" && (
            <label className={FIELD}>
              <span>
                {t("ai.baseUrl")}
                {embed.provider !== "custom" && t("common.optional")}
              </span>
              <input
                className={INPUT}
                value={embed.baseUrl ?? ""}
                placeholder={embed.provider === "ollama" ? "http://localhost:11434" : t("ai.customUrlHint", { url: "https://api.siliconflow.cn/v1" })}
                onChange={(e) => setEmbed({ baseUrl: e.target.value || null })}
              />
            </label>
          )}
          {embed.provider !== "ollama" && (
            <label className={FIELD}>
              <span>
                {t("ai.apiKey")}
                {embed.provider === "custom" && t("common.optional")}
                {hasEmbedKey && embedKey === undefined && <span className="key-saved">{t("ai.keySaved")}</span>}
              </span>
              <div className="flex items-center gap-2">
                <input
                  className={`${INPUT} flex-1`}
                  type="password"
                  autoComplete="off"
                  value={embedKey ?? ""}
                  placeholder={hasEmbedKey ? t("ai.keyKeep") : embed.provider === "openai" ? "sk-…" : ""}
                  onChange={(e) => setEmbedKey(e.target.value)}
                />
                {hasEmbedKey && (
                  <button className={BTN} onClick={() => (setEmbedKey(""), setHasEmbedKey(false))} title={t("ai.keyClear")}>
                    {t("common.clear")}
                  </button>
                )}
              </div>
            </label>
          )}
        </>
      )}
      <div className="sticky bottom-0 -mx-1 mt-4 flex items-center gap-2 border-t border-[var(--line)] bg-[var(--surface)]/95 px-1 pt-3 pb-1 backdrop-blur-sm">
        {message ? (
          <span className={message.ok ? "ok-text small" : "error small"}>{message.text}</span>
        ) : (
          dirty && <span className="text-xs font-medium text-[var(--warn)]">{t("settings.unsaved")}</span>
        )}
        <span className="spacer" />
        <button className={BTN} onClick={() => run(true)} disabled={!canSave || busy}>
          {busy ? t("ai.testing") : t("ai.test")}
        </button>
        <button className={BTN_PRIMARY} disabled={!canSave || busy} onClick={() => run(false)}>
          {t("common.save")}
        </button>
      </div>
    </div>
  );
}
