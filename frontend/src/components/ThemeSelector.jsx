import { CheckIcon, PaletteIcon } from "lucide-react";
import { useThemeStore } from "../store/useThemeStore";
import { THEMES } from "../constants";
import { capitalize } from "../lib/utils";

// Each option previews its own colors by rendering inside its data-theme.
const ThemeSelector = () => {
  const { theme, setTheme } = useThemeStore();

  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} className="btn btn-ghost btn-sm gap-2" aria-label="Change theme">
        <PaletteIcon className="size-4" />
        <span className="hidden sm:inline text-sm font-normal">{capitalize(theme)}</span>
      </button>

      <ul
        tabIndex={0}
        className="dropdown-content z-50 mt-2 w-56 max-h-80 overflow-y-auto rounded-box bg-base-200 border border-base-300 p-2 shadow-lg"
      >
        {THEMES.map((name) => (
          <li key={name}>
            <button
              className="w-full flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-base-300"
              onClick={() => setTheme(name)}
            >
              <span className="flex items-center gap-2">
                <span data-theme={name} className="flex gap-0.5 rounded bg-base-100 p-1">
                  <span className="size-2 rounded-full bg-primary" />
                  <span className="size-2 rounded-full bg-secondary" />
                  <span className="size-2 rounded-full bg-accent" />
                </span>
                {capitalize(name)}
              </span>
              {theme === name && <CheckIcon className="size-4 text-primary" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ThemeSelector;
