import CheckIcon from "@mui/icons-material/Check";
import {
	Box,
	Button,
	Chip,
	FormControl,
	InputLabel,
	MenuItem,
	Paper,
	Select,
	Stack,
	Typography,
} from "@mui/material";
import { alpha, ThemeProvider } from "@mui/material/styles";
import { useState } from "react";
import { HIGHLIGHT_COLORS, useAppStore } from "../store/useAppStore";
import {
	DEFAULT_CODE_FONT,
	DOCUMENT_FONTS,
	documentFontFamily,
	readDocumentFont,
} from "../theme/documentFonts";
import {
	APPEARANCE_ACCENTS,
	APPEARANCE_PRESETS,
	type AppearanceAccent,
	type AppearancePreset,
	createAppTheme,
	type ThemePreference,
} from "../theme/theme";
import { useThemeMode } from "../theme/useThemeMode";

export function AppearanceSettingsSection() {
	const themeMode = useAppStore((s) => s.themeMode);
	const preset = useAppStore((s) => s.settings.appearancePreset);
	const accent = useAppStore((s) => s.settings.appearanceAccent);
	const documentFont = useAppStore((s) => s.settings.documentFont);
	const highlight = useAppStore((s) => s.settings.highlightColor);
	const applyAppearance = useAppStore((s) => s.applyAppearance);
	const [draft, setDraft] = useState({
		themeMode,
		preset,
		accent,
		documentFont,
		highlight,
	});
	const effectiveMode = useThemeMode(draft.themeMode);
	const previewTheme = createAppTheme(
		effectiveMode,
		draft.preset,
		draft.accent,
	);
	const changed =
		draft.themeMode !== themeMode ||
		draft.preset !== preset ||
		draft.accent !== accent ||
		draft.documentFont !== documentFont ||
		draft.highlight !== highlight;
	const previewFont = documentFontFamily(draft.documentFont);

	return (
		<Stack spacing={2} sx={{ overflowY: "auto", py: 1 }}>
			<FormControl size="small" fullWidth>
				<InputLabel id="appearance-mode-label">Mode</InputLabel>
				<Select
					labelId="appearance-mode-label"
					label="Mode"
					value={draft.themeMode}
					onChange={(event) =>
						setDraft({
							...draft,
							themeMode: event.target.value as ThemePreference,
						})
					}
				>
					<MenuItem value="system">System</MenuItem>
					<MenuItem value="light">Light</MenuItem>
					<MenuItem value="dark">Dark</MenuItem>
				</Select>
			</FormControl>
			<FormControl size="small" fullWidth>
				<InputLabel id="appearance-preset-label">Preset</InputLabel>
				<Select
					labelId="appearance-preset-label"
					label="Preset"
					value={draft.preset}
					onChange={(event) =>
						setDraft({
							...draft,
							preset: event.target.value as AppearancePreset,
						})
					}
				>
					{APPEARANCE_PRESETS.map(({ id, label }) => (
						<MenuItem key={id} value={id}>
							{label}
						</MenuItem>
					))}
				</Select>
			</FormControl>
			<FormControl size="small" fullWidth>
				<InputLabel id="appearance-accent-label">Accent</InputLabel>
				<Select
					labelId="appearance-accent-label"
					label="Accent"
					value={draft.accent ?? "preset"}
					onChange={(event) => {
						const value = event.target.value;
						setDraft({
							...draft,
							accent: value === "preset" ? null : (value as AppearanceAccent),
						});
					}}
				>
					<MenuItem value="preset">Use preset accent</MenuItem>
					{APPEARANCE_ACCENTS.map(({ id, label, [effectiveMode]: color }) => (
						<MenuItem key={id} value={id}>
							<Box
								aria-hidden
								sx={{
									width: 10,
									height: 10,
									mr: 1,
									borderRadius: "50%",
									bgcolor: color,
									display: "inline-block",
								}}
							/>
							{label}
						</MenuItem>
					))}
				</Select>
			</FormControl>
			<FormControl size="small" fullWidth>
				<InputLabel id="appearance-font-label">Document font</InputLabel>
				<Select
					labelId="appearance-font-label"
					label="Document font"
					value={draft.documentFont}
					onChange={(event) =>
						setDraft({
							...draft,
							documentFont: readDocumentFont(event.target.value),
						})
					}
				>
					{DOCUMENT_FONTS.map(({ id, label }) => (
						<MenuItem key={id} value={id}>
							{label}
						</MenuItem>
					))}
				</Select>
			</FormControl>
			<Stack spacing={1}>
				<Typography id="appearance-highlight-label" variant="body2">
					Highlight color
				</Typography>
				<Stack
					direction="row"
					spacing={1.5}
					role="group"
					aria-labelledby="appearance-highlight-label"
				>
					{HIGHLIGHT_COLORS.map((color) => {
						const selected = draft.highlight === color;
						return (
							<Box
								key={color}
								component="button"
								type="button"
								aria-label={`Highlight color ${color}`}
								aria-pressed={selected}
								onClick={() => setDraft({ ...draft, highlight: color })}
								sx={{
									width: 28,
									height: 28,
									p: 0,
									borderRadius: "50%",
									cursor: "pointer",
									bgcolor: alpha(color, 0.85),
									border: 2,
									borderColor: selected ? "text.primary" : "transparent",
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									transition: "transform 100ms",
									"&:hover": { transform: "scale(1.1)" },
								}}
							>
								{selected && (
									<CheckIcon sx={{ fontSize: 16, color: "rgba(0,0,0,0.7)" }} />
								)}
							</Box>
						);
					})}
				</Stack>
			</Stack>
			<ThemeProvider theme={previewTheme}>
				<Paper
					variant="outlined"
					sx={{ p: 2, bgcolor: "background.default", color: "text.primary" }}
				>
					<Stack spacing={1} sx={{ alignItems: "flex-start" }}>
						<Typography variant="subtitle2">Preview</Typography>
						<Typography variant="body2" sx={{ fontFamily: previewFont }}>
							The app SHALL retain the{" "}
							<Box
								component="span"
								sx={{ color: "primary.main", textDecoration: "underline" }}
							>
								selected preferences
							</Box>
							.
						</Typography>
						<Typography
							variant="body2"
							sx={{
								bgcolor: alpha(draft.highlight, 0.45),
								px: 0.5,
								fontFamily: previewFont,
							}}
						>
							Comment highlight
						</Typography>
						<Box
							component="code"
							sx={{
								fontFamily: previewFont ?? DEFAULT_CODE_FONT,
								fontSize: "0.875rem",
							}}
						>
							settings.save()
						</Box>
						<Chip
							label="Spec check warning"
							size="small"
							color="warning"
							variant="outlined"
						/>
					</Stack>
				</Paper>
			</ThemeProvider>
			<Button
				variant="contained"
				sx={{ alignSelf: "flex-end" }}
				disabled={!changed}
				onClick={() =>
					applyAppearance(draft.themeMode, {
						appearancePreset: draft.preset,
						appearanceAccent: draft.accent,
						documentFont: draft.documentFont,
						highlightColor: draft.highlight,
					})
				}
			>
				Apply
			</Button>
		</Stack>
	);
}
