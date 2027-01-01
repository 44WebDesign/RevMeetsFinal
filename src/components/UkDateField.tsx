"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { isoToUk, ukToIso } from "@/lib/ukDate";

export { isoToUk, ukToIso };

/**
 * A date field that always displays and accepts UK format (dd/mm/yyyy),
 * regardless of the browser's locale, while keeping the value as an ISO
 * `yyyy-mm-dd` string (same contract as a native <input type="date">). A
 * calendar button opens the native date picker for point-and-click selection.
 */
export function UkDateField({
  value,
  onChange,
  ariaLabel,
  className,
  style,
}: {
  value: string;
  onChange: (iso: string) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [text, setText] = useState(() => isoToUk(value));
  const nativeRef = useRef<HTMLInputElement>(null);

  // Keep the visible text in sync when the value changes from outside
  // (e.g. quick-date buttons, "clear all").
  useEffect(() => {
    setText(isoToUk(value));
  }, [value]);

  function handleText(next: string) {
    setText(next);
    if (next.trim() === "") {
      onChange("");
      return;
    }
    const iso = ukToIso(next);
    if (iso) onChange(iso);
  }

  function openPicker() {
    const el = nativeRef.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  }

  return (
    <div style={{ position: "relative", ...style }}>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/yyyy"
        aria-label={ariaLabel}
        className={className}
        value={text}
        onChange={(e) => handleText(e.target.value)}
        onBlur={() => {
          // Drop partially-typed / invalid text back to the committed value.
          if (text.trim() !== "" && !ukToIso(text)) setText(isoToUk(value));
        }}
        style={{ paddingRight: "2.1rem", width: "100%" }}
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={openPicker}
        style={{
          position: "absolute",
          right: 4,
          top: 0,
          bottom: 0,
          width: "1.9rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "none",
          border: "none",
          color: "var(--mut)",
          cursor: "pointer",
          padding: 0,
        }}
      >
        <i className="fas fa-calendar" />
      </button>
      {/* Hidden native date input drives the calendar popup. */}
      <input
        ref={nativeRef}
        type="date"
        value={value}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => onChange(e.target.value)}
        style={{
          position: "absolute",
          right: 6,
          bottom: 0,
          width: 1,
          height: 1,
          opacity: 0,
          border: 0,
          padding: 0,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

/**
 * A date-and-time field that shows the date in UK format (dd/mm/yyyy) plus a
 * time input, while keeping the value as a `YYYY-MM-DDTHH:mm` string (the same
 * contract as a native <input type="datetime-local">).
 */
export function UkDateTimeField({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  ariaLabel?: string;
}) {
  const [datePart = "", timePart = ""] = (value || "").split("T");

  function setDate(iso: string) {
    onChange(iso ? `${iso}T${timePart || "00:00"}` : "");
  }
  function setTime(t: string) {
    if (datePart) onChange(`${datePart}T${t || "00:00"}`);
  }

  return (
    <div style={{ display: "flex", gap: ".5rem" }}>
      <UkDateField
        value={datePart}
        onChange={setDate}
        ariaLabel={ariaLabel}
        className="field-input"
        style={{ flex: 1, minWidth: 0 }}
      />
      <input
        type="time"
        className="field-input"
        value={timePart}
        onChange={(e) => setTime(e.target.value)}
        aria-label={ariaLabel ? `${ariaLabel} time` : "Time"}
        style={{ width: "6.5rem", flex: "0 0 auto" }}
      />
    </div>
  );
}
