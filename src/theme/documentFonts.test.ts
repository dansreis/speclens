import { describe, expect, it } from "vitest";
import { documentFontFamily, readDocumentFont } from "./documentFonts";

describe("document font preferences", () => {
	it("retains the original families for unknown and legacy preferences", () => {
		expect(readDocumentFont(undefined)).toBe("default");
		expect(readDocumentFont("unknown")).toBe("default");
		expect(documentFontFamily("default")).toBeUndefined();
	});

	it("resolves every supported non-default font to a local family", () => {
		for (const font of [
			"jetbrains-mono",
			"fira-code",
			"cascadia-mono",
			"source-code-pro",
		] as const) {
			expect(readDocumentFont(font)).toBe(font);
			expect(documentFontFamily(font)).toContain("monospace");
		}
	});
});
