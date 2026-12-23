import { describe, expect, it } from "vitest";
import { createAppTheme, readAppearance, readThemeMode } from "./theme";

describe("appearance palette", () => {
	it("retains the original blue in both modes", () => {
		expect(createAppTheme("light").palette.primary.main).toBe("#2563EB");
		expect(createAppTheme("dark").palette.primary.main).toBe("#2563EB");
		expect(createAppTheme("light").palette.background.default).toBeDefined();
	});

	it("applies an explicit accent and restores the preset accent when cleared", () => {
		const preset = createAppTheme("light", "forest");
		const override = createAppTheme("light", "forest", "violet");
		expect(preset.palette.primary.main).not.toBe("#2563EB");
		expect(override.palette.primary.main).not.toBe(preset.palette.primary.main);
		expect(createAppTheme("light", "forest", null).palette.primary.main).toBe(
			preset.palette.primary.main,
		);
		expect(override.palette.error).toEqual(preset.palette.error);
	});
});

it("preserves saved modes and falls back for missing or unknown preferences", () => {
	expect(readThemeMode("dark")).toBe("dark");
	expect(readThemeMode("light")).toBe("light");
	expect(readThemeMode(undefined)).toBe("system");
	expect(readThemeMode("unknown")).toBe("system");
	expect(readAppearance("unknown", "unknown")).toEqual({
		appearancePreset: "classic",
		appearanceAccent: null,
	});
});
