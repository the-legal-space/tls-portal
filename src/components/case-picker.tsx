"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { matchesCase } from "@/lib/find-case";
import { field } from "./fields";

type Choice = { id: string; title: string; clientName: string; status: string };

const MOST = 30;
const nameOf = (c: Choice) => `${c.title} (${c.clientName})`;

/** Type to find a case, or tap the arrow to see them all. */
export function CasePicker({ cases, value, onChange }: { cases: Choice[]; value: string; onChange: (id: string) => void }) {
  const picked = cases.find((c) => c.id === value);
  const [text, setText] = useState(picked ? nameOf(picked) : "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // With a case picked, the words in the box are its name and not a search.
  const found = cases
    .filter((c) => value !== "" || matchesCase(c, text))
    .sort((a, b) => Number(a.status === "concluded") - Number(b.status === "concluded"));
  const shown = found.slice(0, MOST);

  // Only a case from the list counts, so half typed words can never be sent.
  useEffect(() => {
    input.current?.setCustomValidity(value ? "" : "Pick a case from the list.");
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function show() {
    if (open) return;
    setActive(-1);
    setOpen(true);
    // On a phone the keyboard covers half the screen, so make room for the list.
    if (window.innerWidth < 768) box.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function pick(c: Choice) {
    onChange(c.id);
    setText(nameOf(c));
    setOpen(false);
    // Puts the phone keyboard away.
    input.current?.blur();
  }

  function move(to: number) {
    const next = Math.max(0, Math.min(shown.length - 1, to));
    setActive(next);
    document.getElementById(`case-option-${next}`)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div
      ref={box}
      className="relative scroll-mt-24"
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <input type="hidden" name="caseId" value={value} />
      <input
        ref={input}
        id="caseSearch"
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="case-options"
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `case-option-${active}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        placeholder="Case or client name"
        value={text}
        onFocus={(e) => e.target.select()}
        onClick={show}
        onChange={(e) => {
          setText(e.target.value);
          if (value) onChange("");
          setOpen(true);
          setActive(e.target.value.trim() ? 0 : -1);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) show();
            else move(active + (e.key === "ArrowDown" ? 1 : -1));
          } else if (e.key === "Enter") {
            // Enter picks. It must not send the form.
            e.preventDefault();
            if (open && shown[active]) pick(shown[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`${field} h-13 truncate pr-14`}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "Close the list" : "Show all cases"}
        onClick={() => {
          if (open) return setOpen(false);
          // Half typed words must not hide cases from the full list.
          if (!value) setText("");
          show();
        }}
        className="absolute top-1 right-1 grid size-11 place-items-center rounded-xl hover:bg-head"
      >
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white shadow-lg">
          <ul id="case-options" role="listbox" aria-label="Cases" className="divide-y divide-line">
            {shown.map((c, i) => (
              <li
                key={c.id}
                id={`case-option-${i}`}
                role="option"
                aria-selected={c.id === value}
                // Keeps the cursor in the box, so the list does not close before the tap lands.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(c)}
                className={`flex cursor-pointer items-center gap-3 px-5 py-3.5 hover:bg-head ${i === active ? "bg-head" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words">{c.title}</span>
                  <span className="mt-0.5 block text-sm break-words text-muted">
                    {c.clientName}{c.status === "concluded" && ". Concluded"}
                  </span>
                </span>
                {c.id === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
              </li>
            ))}
          </ul>
          {found.length === 0 && <p role="status" className="p-5 text-sm leading-relaxed text-muted">No case found. Check the spelling, or add a new case.</p>}
          {found.length > MOST && <p className="border-t border-line px-5 py-4 text-sm text-muted">Type a name to see more cases.</p>}
        </div>
      )}
    </div>
  );
}
