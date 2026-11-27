import { useState, type KeyboardEvent, type ReactNode } from "react";

type Tab<Key extends string> = { key: Key; label: ReactNode };

export function Tabs<Key extends string>({
  id,
  label,
  items,
  current,
  select,
  disabled = false,
  vertical = false,
}: {
  id: string;
  label: string;
  items: readonly Tab<Key>[];
  current: Key;
  select: (key: Key) => void;
  disabled?: boolean;
  vertical?: boolean;
}) {
  const [focused, setFocused] = useState<Key | null>(null);
  const tabStop = items.some(({ key }) => key === focused) ? focused : current;
  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]',
      ),
    ];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    if (event.key === "ArrowLeft" || (vertical && event.key === "ArrowUp"))
      buttons[(index + buttons.length - 1) % buttons.length].focus();
    else if (
      event.key === "ArrowRight" ||
      (vertical && event.key === "ArrowDown")
    )
      buttons[(index + 1) % buttons.length].focus();
    else if (event.key === "Home") buttons[0].focus();
    else if (event.key === "End") buttons.at(-1)?.focus();
    else return;
    event.preventDefault();
  }

  return (
    <div
      className="account-tabs"
      role="tablist"
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      onKeyDown={moveFocus}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(null);
      }}
    >
      {items.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          role="tab"
          id={id + "-tab-" + key}
          aria-controls={id + "-panel-" + key}
          aria-selected={key === current}
          aria-disabled={disabled || undefined}
          tabIndex={key === tabStop ? 0 : -1}
          onFocus={() => setFocused(key)}
          onClick={() => {
            if (!disabled) select(key);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({
  id,
  tab,
  active,
  busy,
  children,
}: {
  id: string;
  tab: string;
  active: boolean;
  busy?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={id + "-panel-" + tab}
      aria-labelledby={id + "-tab-" + tab}
      aria-busy={busy || undefined}
      hidden={!active}
      tabIndex={active ? 0 : undefined}
    >
      {active && children}
    </div>
  );
}
