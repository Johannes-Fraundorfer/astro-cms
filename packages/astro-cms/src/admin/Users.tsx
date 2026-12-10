import { useEffect, useState, type FormEvent } from "react";
import { api, timeAgo, type UserAccount } from "./api.ts";
import { Icon } from "./Icon.tsx";

type Toast = (message: string, tone?: "error" | "info") => void;

const MIN_PASSWORD = 10;

/** Editor accounts: who can sign in, adding and removing them, and changing your own password. */
export function UsersDialog({ onClose, toast, signedIn }: { onClose: () => void; toast: Toast; signedIn: boolean }) {
  const [users, setUsers] = useState<UserAccount[] | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  const load = () =>
    api
      .users()
      .then(setUsers)
      .catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await api.addUser(email, password);
      setEmail("");
      setPassword("");
      toast(`Added ${user.email}. Share the password with them yourself.`);
      // The first account turns on logins under `astro dev`: sign in with it.
      if (!signedIn) location.href = "/admin/login";
      else load();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async (user: UserAccount) => {
    const question = user.me
      ? "Remove your own account? You'll be signed out."
      : `Remove ${user.email}? They won't be able to sign in any more.`;
    if (!confirm(question)) return;
    try {
      const { signedOut } = await api.removeUser(user.id);
      if (signedOut) location.href = "/admin/login?signedOut=1";
      else {
        toast(`Removed ${user.email}.`);
        load();
      }
    } catch (err: any) {
      toast(err.message, "error");
    }
  };

  const onChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.changePassword(current, next);
      setCurrent("");
      setNext("");
      toast("Password changed. Your other sessions were signed out.");
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="dialog dialog-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Users"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
      >
        <div className="dialog-head">
          <h2>Users</h2>
          <button type="button" className="btn btn-icon btn-ghost" aria-label="Close" onClick={onClose} autoFocus>
            <Icon name="close" />
          </button>
        </div>
        <div className="dialog-body users">
          <section>
            <h3>Accounts</h3>
            {!users ? (
              <p className="muted">Loading…</p>
            ) : users.length === 0 ? (
              <p className="muted">
                No accounts yet, so this local dashboard needs no login. Adding the first account turns logins on.
              </p>
            ) : (
              <ul className="user-list">
                {users.map((u) => (
                  <li key={u.id}>
                    <span className="user-email">
                      {u.email}
                      {u.me && <span className="type-tag">You</span>}
                    </span>
                    <span className="muted small">Added {timeAgo(u.createdAt)}</span>
                    <button
                      type="button"
                      className="btn btn-icon btn-ghost btn-danger"
                      aria-label={`Remove ${u.email}`}
                      title={users.length <= 1 ? "The last account can't be removed" : `Remove ${u.email}`}
                      disabled={users.length <= 1}
                      onClick={() => onRemove(u)}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3>Add an account</h3>
            <form className="user-form" onSubmit={onAdd}>
              <input
                className="input"
                type="email"
                placeholder="Email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className="input"
                type="password"
                placeholder={`Password (${MIN_PASSWORD}+ characters)`}
                autoComplete="new-password"
                minLength={MIN_PASSWORD}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Icon name="plus" size={14} /> Add
              </button>
            </form>
            <p className="muted small">Every account can edit and publish, and manage other accounts.</p>
          </section>

          {signedIn && (
            <section>
              <h3>Change your password</h3>
              <form className="user-form" onSubmit={onChangePassword}>
                <input
                  className="input"
                  type="password"
                  placeholder="Current password"
                  autoComplete="current-password"
                  required
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
                <input
                  className="input"
                  type="password"
                  placeholder="New password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD}
                  required
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Change
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
