export const DOCUMENT_FONTS = [
	{ id: "default", label: "Default" },
	{ id: "jetbrains-mono", label: "JetBrains Mono" },
	{ id: "fira-code", label: "Fira Code" },
	{ id: "cascadia-mono", label: "Cascadia Mono" },
	{ id: "source-code-pro", label: "Source Code Pro" },
] as const;

export type DocumentFont = (typeof DOCUMENT_FONTS)[number]["id"];

export const DEFAULT_CODE_FONT =
	"ui-monospace, SFMono-Regular, Menlo, monospace";

export function readDocumentFont(value: unknown): DocumentFont {
	return DOCUMENT_FONTS.find(({ id }) => id === value)?.id ?? "default";
}

export function documentFontFamily(font: DocumentFont): string | undefined {
	if (font === "default") return undefined;
	const selected = DOCUMENT_FONTS.find(({ id }) => id === font);
	return selected ? `"${selected.label}", ${DEFAULT_CODE_FONT}` : undefined;
}
