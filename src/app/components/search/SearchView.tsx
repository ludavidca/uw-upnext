"use client";
// The search body shared by the /search page and the desktop palette: the field, filter chips, then
// "N results for …" grouped by day, or an empty state that offers a way out.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type RefObject } from "react";
import { DOW_LONG, MONTHS, monthDay, sameDay, tonight, TODAY } from "@/lib/events";
import { eventHref } from "@/lib/routes";
import { queryWords } from "@/lib/search";
import { useEvents } from "@/lib/useEvents";
import Icon from "../shell/Icon";
import ResultRow from "./ResultRow";
import { CHIPS, LAST_DAY, SUGGESTED_CATS, chipLabel, groupByDay, searchResults } from "./model";

export interface SearchViewProps {
  variant: "page" | "palette";
  q: string;
  onQ: (q: string) => void;
  chips: string[];
  onChips: (chips: string[]) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Phone page: the Cancel button. */
  onCancel?: () => void;
  /** Palette: called after a result is opened. */
  onPick?: () => void;
}

export default function SearchView({ variant, q, onQ, chips, onChips, inputRef, onCancel, onPick }: SearchViewProps) {
  const { status, events } = useEvents();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const words = useMemo(() => queryWords(q), [q]);
  const results = useMemo(() => searchResults(events, q, chips), [events, q, chips]);
  const groups = useMemo(() => groupByDay(results), [results]);
  const [kbState, setKb] = useState({ key: "", i: 0 });
  const resultKey = `${q}|${chips.join(",")}`;
  const kb = kbState.key === resultKey ? Math.min(kbState.i, Math.max(results.length - 1, 0)) : 0;

  // Rows link to ?event= on the current page; on the /search page that keeps ?q= in the URL too.
  const base = useMemo(() => new URLSearchParams(params.toString()), [params]);
  const hrefFor = (id: string) => eventHref(pathname, base, id);
  const openId = params.get("event");

  const toggle = (k: string) => onChips(chips.includes(k) ? chips.filter((c) => c !== k) : [...chips, k]);
  const palette = variant === "palette";

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (palette && results[kb]) {
        router.push(hrefFor(results[kb].id), { scroll: false });
        onPick?.();
      } else inputRef.current?.blur();
      return;
    }
    if (!palette || !results.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const n = (kb + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
    setKb({ key: resultKey, i: n });
    document.getElementById(`sr-${results[n].id}`)?.scrollIntoView({ block: "nearest" });
  };

  let body: React.ReactNode;
  if (status === "loading") {
    body = (
      <div className="sr-loading" role="status">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="sr-sk"><span className="sr-sk-t" /><span><i /><i /></span></div>
        ))}
        <span className="sr-only">Loading events…</span>
      </div>
    );
  } else if (status === "error") {
    body = (
      <div className="sr-empty" role="alert">
        <h2>Couldn’t load events</h2>
        <p>Check your connection, then reload the page.</p>
        <button type="button" className="btn btn-quiet" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  } else if (!results.length) {
    const near = tonight(events).slice(0, 3);
    const singles = words.length > 1 ? words.filter((w) => searchResults(events, w, []).length) : [];
    body = (
      <>
        <div className="sr-empty" role="status">
          <h2>{q.trim() ? `No results for “${q.trim()}”` : "No events match those filters"}</h2>
          <p>
            Search matches the exact words you type in event titles, descriptions, locations, club handles and categories,
            from now to {monthDay(LAST_DAY)}.{words.length > 1 ? " Every word has to appear in the same event." : ""}
            {chips.length ? " Filters narrow it further." : ""}
          </p>
          {(chips.length > 0 || singles.length > 0) && (
            <div className="sr-chips sr-wrap">
              {chips.length > 0 && (
                <button type="button" className="chip" onClick={() => onChips([])}>Clear filters</button>
              )}
              {singles.map((w) => (
                <button key={w} type="button" className="chip" onClick={() => { onChips([]); onQ(w); }}>
                  Search just “{w}”
                </button>
              ))}
            </div>
          )}
          <p className="sr-empty-sub">Or browse a category</p>
          <div className="sr-chips sr-wrap">
            {SUGGESTED_CATS.map((k) => (
              <button key={k} type="button" className="chip" data-cat={k} onClick={() => { onQ(""); onChips([k]); }}>
                {chipLabel(k)}
              </button>
            ))}
          </div>
        </div>
        {near.length > 0 && (
          <section aria-label="Still on tonight">
            <h2 className="sr-dayhead">Still on tonight <span>{near.length}</span></h2>
            {near.map((e, i) => (
              <ResultRow key={e.id} event={e} href={hrefFor(e.id)} words={[]} index={i} open={openId === e.id} onPick={onPick} />
            ))}
          </section>
        )}
      </>
    );
  } else {
    let n = 0;
    body = (
      <>
        <p className="sr-count" role="status">
          {results.length} result{results.length === 1 ? "" : "s"}
          {q.trim() ? ` for “${q.trim()}”` : chips.length ? "" : " coming up"}
        </p>
        {groups.map((g) => (
          <section key={g.key} aria-label={`${DOW_LONG[g.day.getDay()]}, ${MONTHS[g.day.getMonth()]} ${g.day.getDate()}`}>
            <h2 className="sr-dayhead">
              {sameDay(g.day, TODAY) ? "Today" : DOW_LONG[g.day.getDay()]} <span>{monthDay(g.day)}</span>
            </h2>
            {g.events.map((e) => {
              const i = n++;
              return (
                <ResultRow key={e.id} event={e} href={hrefFor(e.id)} words={words} index={i} active={palette && i === kb} option={palette} open={openId === e.id} onPick={onPick} />
              );
            })}
          </section>
        ))}
      </>
    );
  }

  return (
    <div className={`sr sr-${variant}`}>
      <div className="sr-top">
        <div className="sr-inputrow">
          <label className="sr-input">
            <Icon name="search" />
            <span className="sr-only">Search events</span>
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => onQ(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Search events, clubs, buildings"
              autoComplete="off"
              enterKeyHint="search"
              spellCheck={false}
              aria-controls="sr-body"
              {...(palette
                ? {
                    role: "combobox",
                    "aria-expanded": results.length > 0,
                    "aria-autocomplete": "list" as const,
                    "aria-activedescendant": results[kb] ? `sro-${results[kb].id}` : undefined,
                  }
                : {})}
            />
            {q && (
              <button type="button" className="sr-clear" onClick={() => { onQ(""); inputRef.current?.focus(); }} aria-label="Clear search">
                <Icon name="x" small />
              </button>
            )}
          </label>
          {onCancel && (
            <button type="button" className="sr-cancel" onClick={onCancel}>Cancel</button>
          )}
        </div>
        <div className="sr-chips" role="group" aria-label="Filters">
          {CHIPS.map((c) => (
            <button key={c.key} type="button" className="chip" data-cat={c.key} aria-pressed={chips.includes(c.key)} onClick={() => toggle(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="sr-body" id="sr-body" role={palette && results.length ? "listbox" : undefined} aria-label={palette ? "Results" : undefined}>{body}</div>
      {palette && (
        <div className="sr-foot" aria-hidden="true">
          <span><kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> to move</span>
          <span><kbd className="kbd">Enter</kbd> to open</span>
          <span><kbd className="kbd">Esc</kbd> to close</span>
        </div>
      )}
    </div>
  );
}
