import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type Props = { value: string; onChange: (q: string) => void };

export function SearchBox({ value, onChange }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState(value);
  const onChangeRef = useRef(onChange);
  const lastSent = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Follow external changes (e.g. the empty-state link clearing the query).
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === lastSent.current) return;
    const timer = setTimeout(() => {
      lastSent.current = text;
      onChangeRef.current(text);
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <label className="search">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </svg>
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("restaurants.searchPlaceholder")}
        aria-label={t("restaurants.searchPlaceholder")}
      />
    </label>
  );
}
