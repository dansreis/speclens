import type { PaletteMode } from "@mui/material";
import { createTheme } from "@mui/material/styles";

export const APPEARANCE_PRESETS = [
	{ id: "classic", label: "Classic" },
	{ id: "forest", label: "Forest" },
	{ id: "dusk", label: "Dusk" },
] as const;

export const APPEARANCE_ACCENTS = [
	{ id: "blue", label: "Blue", light: "#2563EB", dark: "#60A5FA" },
	{ id: "green", label: "Green", light: "#047857", dark: "#6EE7B7" },
	{ id: "violet", label: "Violet", light: "#6D28D9", dark: "#C4B5FD" },
	{ id: "rose", label: "Rose", light: "#BE185D", dark: "#F9A8D4" },
] as const;

export type AppearancePreset = (typeof APPEARANCE_PRESETS)[number]["id"];
export type AppearanceAccent = (typeof APPEARANCE_ACCENTS)[number]["id"];

export function accentColor(accent: AppearanceAccent, mode: PaletteMode) {
	return APPEARANCE_ACCENTS.find(({ id }) => id === accent)?.[mode];
}

const SURFACES = {
	forest: {
		light: { default: "#F1F7F2", paper: "#FAFDF9" },
		dark: { default: "#141C17", paper: "#1C2920" },
	},
	dusk: {
		light: { default: "#F5F2FA", paper: "#FCFAFF" },
		dark: { default: "#1A1623", paper: "#251E30" },
	},
};

const CLASSIC_PRIMARY = { main: "#2563EB", light: "#60A5FA", dark: "#1E40AF" };

export function createAppTheme(
	mode: PaletteMode,
	preset: AppearancePreset = "classic",
	accent: AppearanceAccent | null = null,
) {
	const defaultAccent = preset === "forest" ? "green" : "violet";
	const main = accent ? accentColor(accent, mode) : undefined;
	return createTheme({
		palette: {
			mode,
			primary:
				preset === "classic" && !main
					? CLASSIC_PRIMARY
					: {
							main:
								main ??
								accentColor(defaultAccent, mode) ??
								CLASSIC_PRIMARY.main,
						},
			...(preset === "classic" ? {} : { background: SURFACES[preset][mode] }),
		},
	});
}

export type ThemePreference = PaletteMode | "system";
export const SYSTEM_COLOR_QUERY = "(prefers-color-scheme: dark)";

export function readThemeMode(value: unknown): ThemePreference {
	return value === "light" || value === "dark" ? value : "system";
}

export function readAccent(value: unknown): AppearanceAccent | null {
	return APPEARANCE_ACCENTS.find(({ id }) => id === value)?.id ?? null;
}

export function readAppearance(preset: unknown, accent: unknown) {
	return {
		appearancePreset:
			APPEARANCE_PRESETS.find(({ id }) => id === preset)?.id ?? "classic",
		appearanceAccent: readAccent(accent),
	} as const;
}

export function resolveThemeMode(
	preference: ThemePreference,
	systemIsDark: boolean,
): PaletteMode {
	if (preference !== "system") return preference;
	return systemIsDark ? "dark" : "light";
}
