import type { CmsConfig } from "../schema.ts";
import { isLocalized, getType } from "../schema.ts";
import type { InvalidDoc, Locale, PendingDoc } from "./api.ts";
import { Icon } from "./Icon.tsx";

/** "Home", or "Home (DE)" for one locale of a translated type. */
export function versionLabel(config: CmsConfig, locales: Locale[], doc: PendingDoc) {
  const type = getType(config, doc.type);
  const localized = type && isLocalized(config, type) && locales.length > 1;
  const title = doc.title === doc.typeTitle ? doc.title : `${doc.typeTitle}: ${doc.title}`;
  return localized ? `${title} (${doc.locale.toUpperCase()})` : title;
}

/** The site's one Publish button, with how many versions are waiting. */
export function PublishButton({
  config,
  locales,
  pending,
  publishing,
  onPublish,
}: {
  config: CmsConfig;
  locales: Locale[];
  pending: PendingDoc[] | null;
  publishing: boolean;
  onPublish: () => void;
}) {
  const n = pending?.length ?? 0;
  const list = pending?.map((d) => versionLabel(config, locales, d)) ?? [];
  const title = n
    ? `Publish everything that changed, in every language:\n${list.slice(0, 15).join("\n")}${n > 15 ? `\n…and ${n - 15} more` : ""}`
    : "Everything is published";
  return (
    <button type="button" className="btn btn-primary btn-publish" disabled={publishing || !n} title={title} onClick={onPublish}>
      {publishing ? "Publishing…" : "Publish"}
      {!publishing && n > 0 && (
        <span className="publish-count" aria-label={`${n} unpublished ${n === 1 ? "change" : "changes"}`}>
          {n}
        </span>
      )}
    </button>
  );
}

/** Why a publish stopped: each page and language with the fields to fix. */
export function PublishErrors({
  config,
  locales,
  docs,
  onOpen,
  onClose,
}: {
  config: CmsConfig;
  locales: Locale[];
  docs: InvalidDoc[];
  onOpen: (doc: InvalidDoc) => void;
  onClose: () => void;
}) {
  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="dialog dialog-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Nothing was published"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
      >
        <div className="dialog-head">
          <h2>Nothing was published</h2>
          <button type="button" className="btn btn-icon btn-ghost" aria-label="Close" onClick={onClose} autoFocus>
            <Icon name="close" />
          </button>
        </div>
        <div className="dialog-body publish-errors">
          <p className="muted">
            The site publishes as a whole, so nothing goes live until these are fixed. Open each one, fill in the
            marked fields, then publish again.
          </p>
          <ul>
            {docs.map((d) => (
              <li key={`${d.type}:${d.id}:${d.locale}`}>
                <button type="button" className="doc-item" onClick={() => onOpen(d)}>
                  <span className="publish-errors-doc">{versionLabel(config, locales, d)}</span>
                  <span className="publish-errors-fields">{d.errors.map((e) => e.message).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
