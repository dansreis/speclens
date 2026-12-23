import AddIcon from "@mui/icons-material/Add";
import ComputerIcon from "@mui/icons-material/Computer";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import FolderOffIcon from "@mui/icons-material/FolderOff";
import GroupIcon from "@mui/icons-material/Group";
import LockIcon from "@mui/icons-material/Lock";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import {
	Badge,
	Box,
	Button,
	ButtonBase,
	Dialog,
	DialogActions,
	DialogContent,
	DialogContentText,
	DialogTitle,
	Divider,
	IconButton,
	ListItemText,
	Menu,
	MenuItem,
	Tooltip,
	Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useEffect, useState } from "react";
import type { Repo, RepoType } from "../lib/repoLoader";
import { type RepoSource, useAppStore } from "../store/useAppStore";
import { useCommentsStore } from "../store/useCommentsStore";
import { APPEARANCE_ACCENTS, accentColor } from "../theme/theme";
import { pickAndAddRepoSource } from "./addRepo";

function typeIcon(type: RepoType) {
	if (type === "private") return <LockIcon sx={{ fontSize: 14 }} />;
	if (type === "organization") return <GroupIcon sx={{ fontSize: 14 }} />;
	return <ComputerIcon sx={{ fontSize: 14 }} />;
}

const isMac =
	typeof navigator !== "undefined" && /mac/i.test(navigator.platform);
const modKey = isMac ? "⌘" : "Ctrl+";

function folderName(path: string): string {
	const trimmed = path.replace(/\/+$/, "");
	const idx = trimmed.lastIndexOf("/");
	return idx === -1 ? trimmed : trimmed.slice(idx + 1);
}

interface SwitcherProps {
	collapsed?: boolean;
}

export function RepositorySwitcher({ collapsed = false }: SwitcherProps) {
	const selectedRepoId = useAppStore((s) => s.selectedRepoId);
	const setSelectedRepoId = useAppStore((s) => s.setSelectedRepoId);
	const repos = useAppStore((s) => s.repos);
	const repoSources = useAppStore((s) => s.repoSources);
	const removeRepoSource = useAppStore((s) => s.removeRepoSource);
	const allComments = useCommentsStore((s) => s.comments);
	const reloadRepo = useAppStore((s) => s.reloadRepo);
	const staleRepos = useAppStore((s) => s.staleRepos);
	const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
	const repoAccents = useAppStore((s) => s.repoAccents);
	const setRepoAccent = useAppStore((s) => s.setRepoAccent);
	const colorMode = useTheme().palette.mode;
	const [accentSource, setAccentSource] = useState<RepoSource | null>(null);
	const [pendingDelete, setPendingDelete] = useState<RepoSource | null>(null);
	const commentsForRepo = pendingDelete
		? allComments.filter((c) => c.repoId === pendingDelete.path).length
		: 0;
	const open = Boolean(anchorEl);

	useEffect(() => {
		if (!selectedRepoId && repos[0]) {
			setSelectedRepoId(repos[0].id);
		}
	}, [selectedRepoId, setSelectedRepoId, repos]);

	const active = repos.find((r) => r.id === selectedRepoId) ?? repos[0];

	const handleOpen = (e: React.MouseEvent<HTMLElement>) =>
		setAnchorEl(e.currentTarget);
	const handleClose = () => setAnchorEl(null);
	const handleSelect = (id: string) => {
		if (id === selectedRepoId) {
			handleClose();
			return;
		}
		// Close the dropdown first, then defer the repo switch by a frame. Switching
		// remounts the whole content subtree (the ErrorBoundary is keyed on the
		// view/selection) and re-renders markdown synchronously; running that on the
		// same tick makes the closing dropdown appear to hang. Deferring lets the
		// menu close paint before the heavy render.
		handleClose();
		requestAnimationFrame(() => setSelectedRepoId(id));
	};
	const handleAdd = async () => {
		handleClose();
		await pickAndAddRepoSource();
	};

	const rows: { source: RepoSource; repo: Repo | null }[] = repoSources.map(
		(source) => ({
			source,
			repo: repos.find((r) => r.id === source.path) ?? null,
		}),
	);

	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			const modifier = isMac ? e.metaKey : e.ctrlKey;
			if (!modifier || e.altKey || e.shiftKey) return;
			const target = e.target as HTMLElement | null;
			if (
				target?.tagName === "INPUT" ||
				target?.tagName === "TEXTAREA" ||
				target?.isContentEditable
			)
				return;
			const num = Number.parseInt(e.key, 10);
			if (!Number.isInteger(num) || num < 1 || num > repos.length) return;
			e.preventDefault();
			setSelectedRepoId(repos[num - 1].id);
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, [setSelectedRepoId, repos]);

	const hasAnyRows = repoSources.length > 0;

	const trigger = (
		<ButtonBase
			onClick={handleOpen}
			aria-haspopup="menu"
			aria-expanded={open ? "true" : undefined}
			sx={{
				width: "100%",
				display: "flex",
				alignItems: "center",
				gap: 1.25,
				px: collapsed ? 0.5 : 1,
				py: 0.75,
				borderRadius: 1,
				textAlign: "left",
				justifyContent: collapsed ? "center" : "flex-start",
				transition: "background-color 150ms",
				"&:hover": { bgcolor: "action.hover" },
			}}
		>
			<Box
				component="img"
				src="/speclens.png"
				alt=""
				sx={{
					width: 32,
					height: 32,
					flexShrink: 0,
				}}
			/>
			{!collapsed && (
				<>
					<Box
						sx={{
							display: "flex",
							flexDirection: "column",
							flex: 1,
							minWidth: 0,
						}}
					>
						<Typography
							variant="body2"
							sx={{
								fontWeight: 600,
								lineHeight: 1.2,
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
							}}
						>
							{active ? active.name : "No repository"}
						</Typography>
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{
								lineHeight: 1.2,
								fontFamily:
									active?.hasGit && active.headSha
										? "ui-monospace, monospace"
										: undefined,
							}}
						>
							{active
								? active.hasGit
									? (active.headSha?.slice(0, 7) ?? "local")
									: "local"
								: "Click to add"}
						</Typography>
					</Box>
					<UnfoldMoreIcon
						fontSize="small"
						sx={{ ml: 0.5, color: "text.secondary" }}
					/>
				</>
			)}
		</ButtonBase>
	);

	let loadedIndex = 0;

	const activeStale = active ? !!staleRepos[active.id] : false;
	const expandedTrigger =
		!collapsed && active ? (
			<Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
				<Box sx={{ flex: 1, minWidth: 0 }}>{trigger}</Box>
				<Tooltip
					title={
						activeStale
							? "Changes detected on disk since this repository was loaded. Click to refresh and pick them up."
							: "Reload repository"
					}
					placement="bottom"
					arrow
				>
					<Badge
						overlap="circular"
						anchorOrigin={{ vertical: "top", horizontal: "right" }}
						badgeContent={activeStale ? "⚠️" : null}
						sx={{
							"& .MuiBadge-badge": {
								fontSize: "0.75rem",
								minWidth: 16,
								height: 16,
								padding: 0,
								bgcolor: "transparent",
							},
						}}
					>
						<IconButton
							size="small"
							onClick={() => reloadRepo(active.id)}
							aria-label={
								activeStale
									? "Reload repository (changes detected)"
									: "Reload repository"
							}
							sx={{
								color: activeStale ? "warning.main" : "text.secondary",
							}}
						>
							<RefreshIcon fontSize="small" />
						</IconButton>
					</Badge>
				</Tooltip>
			</Box>
		) : null;

	return (
		<>
			{collapsed && active ? (
				<Tooltip title={active.name} placement="right" arrow>
					{trigger}
				</Tooltip>
			) : expandedTrigger ? (
				expandedTrigger
			) : (
				trigger
			)}
			<Menu
				anchorEl={anchorEl}
				open={open}
				onClose={handleClose}
				anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
				transformOrigin={{ vertical: "top", horizontal: "left" }}
				slotProps={{
					paper: { sx: { minWidth: 280, mt: 0.5 } },
					list: { sx: { py: 0.5 } },
				}}
			>
				<Typography
					variant="caption"
					color="text.secondary"
					sx={{ px: 2, py: 0.5, display: "block" }}
				>
					Repositories
				</Typography>
				{!hasAnyRows && (
					<Box sx={{ px: 2, py: 1.5 }}>
						<Typography variant="body2" color="text.secondary">
							No repositories yet.
						</Typography>
					</Box>
				)}
				{rows.map(({ source, repo }) => {
					const isMissing = source.missing || !repo;
					const isActive = repo?.id === active?.id && !!repo;
					const shortcutIdx = !isMissing && repo ? ++loadedIndex : null;
					const accent = repoAccents.get(source.path);
					const color = accent && accentColor(accent, colorMode);
					return (
						<MenuItem
							key={source.path}
							selected={isActive}
							onClick={() => {
								if (isMissing || !repo) return;
								handleSelect(repo.id);
							}}
							sx={{
								gap: 1.25,
								py: 1,
								cursor: isMissing ? "default" : "pointer",
								opacity: isMissing ? 0.65 : 1,
								"&:hover": isMissing ? { bgcolor: "transparent" } : undefined,
							}}
						>
							<Box
								sx={{
									width: 24,
									height: 24,
									borderRadius: 0.75,
									border: 1,
									borderColor:
										color ?? (isMissing ? "warning.main" : "divider"),
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									flexShrink: 0,
									color: isMissing ? "warning.main" : "text.secondary",
								}}
							>
								{isMissing ? (
									<FolderOffIcon sx={{ fontSize: 14 }} />
								) : repo ? (
									typeIcon(repo.type)
								) : null}
							</Box>
							<ListItemText
								primary={repo?.name ?? folderName(source.path)}
								secondary={
									isMissing ? `Folder not found · ${source.path}` : source.path
								}
								slotProps={{
									primary: {
										variant: "body2",
										sx: { fontWeight: isActive ? 600 : 400 },
									},
									secondary: {
										variant: "caption",
										sx: {
											overflow: "hidden",
											textOverflow: "ellipsis",
											whiteSpace: "nowrap",
											color: isMissing ? "warning.main" : "text.secondary",
										},
									},
								}}
							/>
							{shortcutIdx !== null && (
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ ml: 2, fontFamily: "ui-monospace, monospace" }}
								>
									{modKey}
									{shortcutIdx}
								</Typography>
							)}
							<Tooltip title="Repository accent" placement="left" arrow>
								<IconButton
									size="small"
									aria-label={`Change accent for ${source.path}`}
									onClick={(event) => {
										event.stopPropagation();
										handleClose();
										setAccentSource(source);
									}}
									sx={{ color: color ?? "text.secondary" }}
								>
									<PaletteOutlinedIcon sx={{ fontSize: 16 }} />
								</IconButton>
							</Tooltip>
							<Tooltip title="Remove from list" placement="left" arrow>
								<IconButton
									size="small"
									onClick={(e) => {
										e.stopPropagation();
										setPendingDelete(source);
									}}
									sx={{ color: "error.main" }}
								>
									<DeleteOutlineIcon sx={{ fontSize: 16 }} />
								</IconButton>
							</Tooltip>
						</MenuItem>
					);
				})}
				<Divider sx={{ my: 0.5 }} />
				<MenuItem
					onClick={handleAdd}
					sx={{ gap: 1.25, py: 1, color: "text.secondary" }}
				>
					<Box
						sx={{
							width: 24,
							height: 24,
							borderRadius: 0.75,
							border: 1,
							borderColor: "divider",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							flexShrink: 0,
						}}
					>
						<AddIcon sx={{ fontSize: 16 }} />
					</Box>
					<ListItemText
						primary="Add repository"
						slotProps={{
							primary: { variant: "body2", sx: { fontWeight: 500 } },
						}}
					/>
				</MenuItem>
			</Menu>
			<Dialog
				open={accentSource !== null}
				onClose={() => setAccentSource(null)}
				fullWidth
				maxWidth="xs"
			>
				<DialogTitle>Repository accent</DialogTitle>
				<DialogContent>
					<DialogContentText sx={{ mb: 1, overflowWrap: "anywhere" }}>
						{accentSource?.path}
					</DialogContentText>
					{accentSource && (
						<>
							<Button
								aria-pressed={!repoAccents.has(accentSource.path)}
								fullWidth
								sx={{ justifyContent: "flex-start" }}
								onClick={() => {
									setRepoAccent(accentSource.path, null);
									setAccentSource(null);
								}}
							>
								No accent
							</Button>
							{APPEARANCE_ACCENTS.map(({ id, label, [colorMode]: color }) => (
								<Button
									key={id}
									aria-pressed={repoAccents.get(accentSource.path) === id}
									fullWidth
									sx={{ justifyContent: "flex-start" }}
									onClick={() => {
										setRepoAccent(accentSource.path, id);
										setAccentSource(null);
									}}
								>
									<Box
										aria-hidden
										sx={{
											bgcolor: color,
											width: 10,
											height: 10,
											borderRadius: "50%",
											mr: 1,
										}}
									/>
									{label}
								</Button>
							))}
						</>
					)}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setAccentSource(null)}>Close</Button>
				</DialogActions>
			</Dialog>
			<Dialog
				open={!!pendingDelete}
				onClose={() => setPendingDelete(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>Remove repository?</DialogTitle>
				<DialogContent>
					<DialogContentText>
						This will remove{" "}
						<Box component="span" sx={{ fontWeight: 600 }}>
							{pendingDelete ? folderName(pendingDelete.path) : ""}
						</Box>{" "}
						from your list. The folder on disk is not affected.
					</DialogContentText>
					{commentsForRepo > 0 && (
						<DialogContentText sx={{ mt: 1.5, color: "warning.main" }}>
							This will also permanently delete{" "}
							<Box component="span" sx={{ fontWeight: 600 }}>
								{commentsForRepo}
							</Box>{" "}
							comment{commentsForRepo === 1 ? "" : "s"} attached to this repo.
						</DialogContentText>
					)}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPendingDelete(null)}>Cancel</Button>
					<Button
						color="error"
						variant="contained"
						onClick={() => {
							if (pendingDelete) {
								// removeRepoSource also deletes this repo's comments + cache.
								removeRepoSource(pendingDelete.path);
							}
							setPendingDelete(null);
						}}
					>
						Remove
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}
