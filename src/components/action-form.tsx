"use client";

import { Eye, EyeOff } from "lucide-react";
import { startTransition, useState, type ReactNode } from "react";
import { field, label } from "./fields";

/** A form that keeps what was typed when there is an error, and holds early taps on slow phones. */
export function ActionForm({ act, className, children }: {
  act: (form: FormData) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form
      action={act}
      onSubmit={(e) => {
        e.preventDefault();
        const button = (e.nativeEvent as SubmitEvent).submitter;
        const form = new FormData(e.currentTarget, button);
        startTransition(() => act(form));
      }}
      className={className}
    >
      {children}
    </form>
  );
}

export function PasswordField({ isNew = false, title = "Password", name = "password", placeholder }: {
  isNew?: boolean; title?: string; name?: string; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className={label}>{title}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? 10 : undefined}
          placeholder={placeholder}
          autoCapitalize="none"
          spellCheck={false}
          required
          className={`${field} h-13 pr-14`}
        />
        <button
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          aria-controls={name}
          onClick={() => setShow(!show)}
          className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-xl text-muted hover:text-ink"
        >
          {show ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {isNew && <p className="mt-2 text-xs text-muted">At least 10 characters.</p>}
    </div>
  );
}
