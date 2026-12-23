import { useSyncExternalStore } from "react";
import {
	resolveThemeMode,
	SYSTEM_COLOR_QUERY,
	type ThemePreference,
} from "./theme";

function subscribeToSystemTheme(notify: () => void) {
	const media = window.matchMedia(SYSTEM_COLOR_QUERY);
	media.addEventListener("change", notify);
	return () => media.removeEventListener("change", notify);
}

const ignoreSystemTheme = () => () => {};

export function useThemeMode(preference: ThemePreference) {
	const systemIsDark = useSyncExternalStore(
		preference === "system" ? subscribeToSystemTheme : ignoreSystemTheme,
		() => window.matchMedia(SYSTEM_COLOR_QUERY).matches,
	);
	return resolveThemeMode(preference, systemIsDark);
}
