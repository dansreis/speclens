import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import SearchIcon from "@mui/icons-material/Search";
import {
	Alert,
	Backdrop,
	Box,
	Button,
	ButtonBase,
	CircularProgress,
	CssBaseline,
	IconButton,
	LinearProgress,
	Snackbar,
	ThemeProvider,
	Tooltip,
	Typography,
} from "@mui/material";
import { getVersion, setTheme } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useMemo, useRef, useState } from "react";
import { CommentsPanel } from "./comments/CommentsPanel";
import { useDocumentOrphans } from "./lib/orphanDetection";
import {
	isNewerVersion,
	RELEASES_API,
	RELEASES_PAGE,
	shouldCheck,
} from "./lib/updateCheck";
import { useMinDelay } from "./lib/useMinDelay";
import { useRepoSyncWatcher } from "./lib/useRepoSyncWatcher";
import { TutorialDialog } from "./onboarding/TutorialDialog";
import { pickAndAddRepoSource } from "./repos/addRepo";
import { SplashScreen } from "./SplashScreen";
import { SearchPalette } from "./search/SearchPalette";
import { AppSidebar } from "./sidebar/AppSidebar";
import { AiSummaryPanel } from "./specs/AiSummaryPanel";
import { SpecChecksPanel } from "./specs/SpecChecksPanel";
import { bootstrap } from "./store/bootstrap";
import { useAiStore } from "./store/useAiStore";
import {
	getNavSnapshot,
	type NavSnapshot,
	navSnapshotsEqual,
	useAppStore,
} from "./store/useAppStore";
import { useCommentsStore } from "./store/useCommentsStore";
import { accentColor, createAppTheme } from "./theme/theme";
import { useThemeMode } from "./theme/useThemeMode";
import { Breadcrumbs } from "./views/Breadcrumbs";
import { ChangesView } from "./views/ChangesView";
import { ChecksView } from "./views/ChecksView";
import { ErrorBoundary } from "./views/ErrorBoundary";
import { FlowView } from "./views/FlowView";
import { FolderView } from "./views/FolderView";
import { GraphView } from "./views/GraphView";
import { OverviewView } from "./views/OverviewView";
import { SchemasView } from "./views/SchemasView";
import { SpecsView } from "./views/SpecsView";
import { TimelineView } from "./views/TimelineView";

function changeKey(c: { slug: string; archived: boolean }): string {
	return `${c.archived ? "archive/" : ""}${c.slug}`;
}

export function HydrationGate({ children }: { children: React.ReactNode }) {
	const [ready, setReady] = useState(false);
	useEffect(() => {
		let cancelled = false;
		bootstrap()
			.then(() => {
				if (!cancelled) setReady(true);
			})
			.catch((err) => {
				console.error("bootstrap failed", err);
				if (!cancelled) setReady(true);
			});
		return () => {
			cancelled = true;
		};
	}, []);
	if (!ready) {
		return <SplashScreen />;
	}
	return <>{children}</>;
}

function App() {
	const themeMode = useThemeMode(useAppStore((s) => s.themeMode));
	const appearancePreset = useAppStore((s) => s.settings.appearancePreset);
	const appearanceAccent = useAppStore((s) => s.settings.appearanceAccent);
	const view = useAppStore((s) => s.view);
	const selectedRepoId = useAppStore((s) => s.selectedRepoId);
	const selectedChangeKey = useAppStore((s) => s.selectedChangeKey);
	const selectedSpec = useAppStore((s) => s.selectedSpec);
	const selectedFolderDoc = useAppStore((s) => s.selectedFolderDoc);
	const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
	const toggleSidebarCollapsed = useAppStore((s) => s.toggleSidebarCollapsed);
	const canGoBack = useAppStore((s) => s.navPast.length > 0);
	const canGoForward = useAppStore((s) => s.navFuture.length > 0);
	const zoomIn = useAppStore((s) => s.zoomIn);
	const zoomOut = useAppStore((s) => s.zoomOut);
	const resetZoom = useAppStore((s) => s.resetZoom);
	const repos = useAppStore((s) => s.repos);
	const repoSources = useAppStore((s) => s.repoSources);
	const reloadAllSources = useAppStore((s) => s.reloadAllSources);
	const reposLoading = useAppStore((s) => s.reposLoading);
	const blockingLoad = useAppStore((s) => s.blockingLoad);
	const theme = useMemo(
		() => createAppTheme(themeMode, appearancePreset, appearanceAccent),
		[themeMode, appearancePreset, appearanceAccent],
	);
	const allComments = useCommentsStore((s) => s.comments);
	const summaryUnseen = useAiStore((s) => s.docSummary.unseen);
	const summaryTitle = useAiStore((s) => s.docSummary.title);

	// Show the branded splash for at least 2s on cold start, even if loading is
	// instant. Measured from launch, so a slow load doesn't stack extra delay.
	const minSplashElapsed = useMinDelay(2000);

	useRepoSyncWatcher();
	useDocumentOrphans(allComments, repos);

	// Daily update check (disabled via Settings → General). One request to the
	// GitHub releases API; failures (offline, rate limit) stay silent, and a
	// dismissed version is never re-announced.
	const updateCheck = useAppStore((s) => s.settings.updateCheck);
	const updateTag = useAppStore((s) => s.updateAvailableTag);
	const setUpdateTag = useAppStore((s) => s.setUpdateAvailableTag);
	const [updateToastOpen, setUpdateToastOpen] = useState(false);
	useEffect(() => {
		if (!updateCheck) return;
		let stale = false;
		void (async () => {
			try {
				const current = await getVersion();
				// Badge persists across launches from the cached last result,
				// even on days the fetch is skipped.
				const cachedTag = localStorage.getItem("updateLatestTag");
				if (!stale && cachedTag && isNewerVersion(cachedTag, current)) {
					setUpdateTag(cachedTag);
				}
				const gate = {
					lastCheckedAt:
						Number(localStorage.getItem("updateCheckedAt")) || null,
					dismissedTag: localStorage.getItem("updateDismissedTag"),
				};
				if (!shouldCheck(gate, Date.now())) return;
				const res = await fetch(RELEASES_API);
				if (!res.ok) return;
				const rel = (await res.json()) as { tag_name?: string };
				localStorage.setItem("updateCheckedAt", String(Date.now()));
				if (stale || !rel.tag_name) return;
				localStorage.setItem("updateLatestTag", rel.tag_name);
				if (isNewerVersion(rel.tag_name, current)) {
					setUpdateTag(rel.tag_name);
					// The toast is the one-time announcement; the About-icon
					// badge stays regardless of dismissal.
					if (gate.dismissedTag !== rel.tag_name) setUpdateToastOpen(true);
				}
			} catch {
				// offline / rate-limited / non-Tauri dev - silently skip
			}
		})();
		return () => {
			stale = true;
		};
	}, [updateCheck, setUpdateTag]);

	// Keep the native window chrome (title bar) on the app's theme instead of
	// following macOS, so a light app never gets a dark title bar (and vice
	// versa).
	useEffect(() => {
		setTheme(themeMode).catch(() => {
			// platform without app-theme support - the webview theme still applies
		});
	}, [themeMode]);

	useEffect(() => {
		if (repoSources.length > 0 && repos.length === 0) {
			reloadAllSources();
		}
	}, [repoSources.length, repos.length, reloadAllSources]);

	// First-launch onboarding: tutorialSeen is hydrated before App mounts (see
	// HydrationGate), so this fires exactly once per install. The dialog itself
	// only renders after the splash early-return clears.
	useEffect(() => {
		if (!useAppStore.getState().tutorialSeen) {
			useAppStore.getState().openTutorial();
		}
	}, []);

	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			const modifier = e.metaKey || e.ctrlKey;
			if (!modifier || e.altKey) return;
			const target = e.target as HTMLElement | null;
			if (
				target?.tagName === "INPUT" ||
				target?.tagName === "TEXTAREA" ||
				target?.isContentEditable
			)
				return;
			if (e.key === "=" || e.key === "+") {
				e.preventDefault();
				zoomIn();
			} else if (e.key === "-") {
				e.preventDefault();
				zoomOut();
			} else if (e.key === "0") {
				e.preventDefault();
				resetZoom();
			} else if (e.key === "k" || e.key === "K") {
				e.preventDefault();
				setSearchOpen((o) => !o);
			} else if (e.key === "[") {
				e.preventDefault();
				useAppStore.getState().goBack();
			} else if (e.key === "]") {
				e.preventDefault();
				useAppStore.getState().goForward();
			}
		};
		document.addEventListener("keydown", handler);
		return () => document.removeEventListener("keydown", handler);
	}, [zoomIn, zoomOut, resetZoom]);

	// Mouse buttons 4 (back) and 5 (forward).
	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (e.button === 3) {
				e.preventDefault();
				useAppStore.getState().goBack();
			} else if (e.button === 4) {
				e.preventDefault();
				useAppStore.getState().goForward();
			}
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);

	// Track navigation history: push the prior snapshot to the past whenever a
	// nav field changes (unless the change came from goBack/goForward). Writes
	// landing in the same microtask are coalesced into ONE entry holding the
	// state before the first write: click handlers navigate in several store
	// writes (e.g. setView + setSelectedChangeKey), and pushing each one would
	// make "back" restore the intermediate write - the half-navigated state -
	// instead of the view the user actually came from.
	useEffect(() => {
		let pending: NavSnapshot | null = null;
		return useAppStore.subscribe(
			getNavSnapshot,
			(_next, prev) => {
				if (useAppStore.getState()._navRestoring) return;
				if (pending) return;
				pending = prev;
				queueMicrotask(() => {
					const snapshot = pending;
					pending = null;
					// Skip no-ops (state churned but settled back where it started).
					if (
						snapshot &&
						!navSnapshotsEqual(snapshot, getNavSnapshot(useAppStore.getState()))
					) {
						useAppStore.getState().pushNavSnapshot(snapshot);
					}
				});
			},
			{ equalityFn: navSnapshotsEqual },
		);
	}, []);

	const activeRepo = repos.find((r) => r.id === selectedRepoId) ?? repos[0];
	const activeRepoAccent = useAppStore(
		(s) => activeRepo && s.repoAccents.get(activeRepo.id),
	);

	const activeChange = useMemo(() => {
		if (!activeRepo) return null;
		if (view === "changes" && selectedChangeKey) {
			return (
				activeRepo.changes.find((c) => changeKey(c) === selectedChangeKey) ??
				null
			);
		}
		if (view === "specs" && selectedSpec) {
			return (
				activeRepo.changes.find((c) =>
					Object.keys(c.specs).includes(selectedSpec),
				) ?? null
			);
		}
		return null;
	}, [activeRepo, view, selectedChangeKey, selectedSpec]);

	const [commentsOpen, setCommentsOpen] = useState(false);
	const [commentsPinned, setCommentsPinned] = useState(false);
	const [searchOpen, setSearchOpen] = useState(false);

	// Only one right panel (comments / spec checks / AI summary) may be open
	// at a time - side-by-side stacking eats the document area. Whichever
	// opened last wins: the effect detects the false→true transition and
	// closes the other two. Their own open state lives where it always did
	// (App, useAppStore, useAiStore); this is just the arbiter.
	const checksPanelOpen = useAppStore((s) => s.specChecksPanelOpen);
	const setSpecChecksPanelOpen = useAppStore((s) => s.setSpecChecksPanelOpen);
	const aiPanelOpen = useAiStore((s) => s.docSummary.open);
	const closeDocSummaryPanel = useAiStore((s) => s.closeDocSummaryPanel);
	const prevPanels = useRef({ comments: false, checks: false, ai: false });
	useEffect(() => {
		const prev = prevPanels.current;
		if (commentsOpen && !prev.comments) {
			setSpecChecksPanelOpen(false);
			closeDocSummaryPanel();
		} else if (checksPanelOpen && !prev.checks) {
			setCommentsOpen(false);
			closeDocSummaryPanel();
		} else if (aiPanelOpen && !prev.ai) {
			setCommentsOpen(false);
			setSpecChecksPanelOpen(false);
		}
		prevPanels.current = {
			comments: commentsOpen,
			checks: checksPanelOpen,
			ai: aiPanelOpen,
		};
	}, [
		commentsOpen,
		checksPanelOpen,
		aiPanelOpen,
		setSpecChecksPanelOpen,
		closeDocSummaryPanel,
	]);

	const hasActiveDocument =
		!!activeChange ||
		(view === "specs" && !!selectedSpec) ||
		(view === "folder" && !!selectedFolderDoc);

	useEffect(() => {
		if (!hasActiveDocument) setCommentsOpen(false);
	}, [hasActiveDocument]);

	const sharedDetailProps = {
		commentsOpen,
		onToggleComments: () => setCommentsOpen((o) => !o),
	};

	// Keep the branded splash up through the initial repository load (repos not
	// yet populated) so the empty "no project" state never flashes before content,
	// and for a minimum duration so it doesn't flash by on fast starts. Subsequent
	// reloads keep repos populated, so this only triggers on cold start.
	if (!minSplashElapsed || (reposLoading && repos.length === 0)) {
		return (
			<ThemeProvider theme={theme}>
				<CssBaseline />
				<SplashScreen />
			</ThemeProvider>
		);
	}

	return (
		<ThemeProvider theme={theme}>
			<CssBaseline />
			{reposLoading && (
				<LinearProgress
					aria-label="Loading repositories"
					sx={{
						position: "fixed",
						top: 0,
						left: 0,
						right: 0,
						height: 3,
						zIndex: (t) => t.zIndex.tooltip + 1,
					}}
				/>
			)}
			<Backdrop
				open={blockingLoad}
				sx={{
					bgcolor: "background.default",
					color: "text.primary",
					zIndex: (t) => t.zIndex.modal + 1,
					flexDirection: "column",
					gap: 2,
				}}
			>
				<CircularProgress color="primary" />
				<Box sx={{ textAlign: "center", maxWidth: 360 }}>
					<Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
						Loading repository
					</Typography>
					<Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
						Reading files and walking git history. This can take a few seconds
						for repos with long histories.
					</Typography>
				</Box>
			</Backdrop>
			<Box
				sx={{
					height: "100vh",
					display: "flex",
					flexDirection: "row",
				}}
			>
				<AppSidebar />
				<Box
					sx={{
						flex: 1,
						display: "flex",
						flexDirection: "column",
						minWidth: 0,
					}}
				>
					<Box
						component="header"
						sx={{
							display: "flex",
							alignItems: "center",
							gap: 1.5,
							px: 1.5,
							py: 0.5,
							borderBottom: 1,
							borderColor: "divider",
							height: 48,
						}}
					>
						<Tooltip
							title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
						>
							<IconButton
								onClick={toggleSidebarCollapsed}
								aria-label="Toggle sidebar"
								size="small"
								sx={{
									color: "text.secondary",
									transform: sidebarCollapsed ? "rotate(180deg)" : "none",
									transition: "transform 200ms",
								}}
							>
								<MenuOpenIcon fontSize="small" />
							</IconButton>
						</Tooltip>
						<Box sx={{ display: "flex", alignItems: "center" }}>
							<Tooltip title="Back (⌘[)">
								<span>
									<IconButton
										onClick={() => useAppStore.getState().goBack()}
										disabled={!canGoBack}
										aria-label="Go back"
										size="small"
										sx={{ color: "text.secondary" }}
									>
										<ArrowBackIosNewIcon sx={{ fontSize: 16 }} />
									</IconButton>
								</span>
							</Tooltip>
							<Tooltip title="Forward (⌘])">
								<span>
									<IconButton
										onClick={() => useAppStore.getState().goForward()}
										disabled={!canGoForward}
										aria-label="Go forward"
										size="small"
										sx={{ color: "text.secondary" }}
									>
										<ArrowForwardIosIcon sx={{ fontSize: 16 }} />
									</IconButton>
								</span>
							</Tooltip>
						</Box>
						{activeRepo && (
							<Box
								sx={{
									display: "flex",
									alignItems: "center",
									gap: 0.75,
									minWidth: 0,
								}}
							>
								{activeRepoAccent && (
									<Box
										aria-hidden
										sx={{
											width: 8,
											height: 8,
											flexShrink: 0,
											borderRadius: "50%",
											bgcolor: accentColor(activeRepoAccent, themeMode),
										}}
									/>
								)}
								<Typography noWrap variant="body2" title={activeRepo.name}>
									{activeRepo.name}
								</Typography>
							</Box>
						)}
						<Breadcrumbs activeChange={activeChange} />
						<Box sx={{ flex: 1 }} />
						<ButtonBase
							onClick={() => setSearchOpen(true)}
							aria-label="Open search"
							sx={{
								display: "flex",
								alignItems: "center",
								gap: 1,
								px: 2,
								py: 0.75,
								borderRadius: 1,
								bgcolor: "action.hover",
								color: "text.secondary",
								fontSize: "0.875rem",
								minWidth: 220,
								justifyContent: "flex-start",
								transition: "background-color 150ms, color 150ms",
								"&:hover": {
									bgcolor: "action.selected",
									color: "text.primary",
								},
							}}
						>
							<SearchIcon fontSize="small" />
							<Box sx={{ flex: 1, textAlign: "left" }}>Search…</Box>
							<Box
								component="kbd"
								sx={{
									fontSize: "0.6875rem",
									bgcolor: "background.default",
									px: 0.75,
									py: 0.25,
									borderRadius: 0.5,
									border: 1,
									borderColor: "divider",
									fontFamily: "ui-monospace, monospace",
								}}
							>
								⌘K
							</Box>
						</ButtonBase>
					</Box>
					<Box
						sx={{
							flex: 1,
							display: "flex",
							minHeight: 0,
							position: "relative",
							overflow: "hidden",
						}}
					>
						<Box
							sx={{
								flex: 1,
								display: "flex",
								flexDirection: "column",
								overflowY: activeChange ? "hidden" : "auto",
								minWidth: 0,
								minHeight: 0,
							}}
						>
							<ErrorBoundary
								key={`${view}:${selectedSpec ?? ""}:${selectedChangeKey ?? ""}`}
							>
								{!activeRepo ? (
									reposLoading && repoSources.length > 0 ? (
										<Box
											sx={{
												flex: 1,
												display: "flex",
												flexDirection: "column",
												alignItems: "center",
												justifyContent: "center",
												gap: 1.5,
												p: 4,
												textAlign: "center",
											}}
										>
											<CircularProgress size={28} />
											<Typography variant="body2" color="text.secondary">
												Loading {repoSources.length} repositor
												{repoSources.length === 1 ? "y" : "ies"}…
											</Typography>
										</Box>
									) : (
										<Box
											sx={{
												flex: 1,
												display: "flex",
												flexDirection: "column",
												alignItems: "center",
												justifyContent: "center",
												gap: 2,
												p: 4,
												textAlign: "center",
											}}
										>
											<Typography variant="h6" color="text.secondary">
												{repos.length === 0 && repoSources.length === 0
													? "No repositories yet"
													: "No repository selected"}
											</Typography>
											<Typography
												variant="body2"
												color="text.secondary"
												sx={{ maxWidth: 420 }}
											>
												Add a folder containing an{" "}
												<Box component="code">openspec/</Box> directory to start
												browsing its proposals, tasks, and specs.
											</Typography>
											<Button
												variant="contained"
												startIcon={<CreateNewFolderOutlinedIcon />}
												onClick={() => pickAndAddRepoSource()}
											>
												Add repository
											</Button>
										</Box>
									)
								) : view === "overview" ? (
									<OverviewView repo={activeRepo} />
								) : view === "specs" ? (
									<SpecsView repo={activeRepo} {...sharedDetailProps} />
								) : view === "changes" ? (
									<ChangesView repo={activeRepo} {...sharedDetailProps} />
								) : view === "checks" ? (
									<ChecksView repo={activeRepo} />
								) : view === "schemas" ? (
									<SchemasView repo={activeRepo} />
								) : view === "folder" ? (
									<FolderView repo={activeRepo} {...sharedDetailProps} />
								) : view === "flow" ? (
									<FlowView />
								) : view === "graph" ? (
									<GraphView repo={activeRepo} />
								) : (
									<TimelineView repo={activeRepo} />
								)}
							</ErrorBoundary>
						</Box>
						{/* AI panel sits inside (left of) the comments panel: both are
						    in-flow when visible, so opening both shows them side by
						    side. An unpinned comments panel floats over the row edge,
						    matching how it already overlays document content. */}
						<AiSummaryPanel />
						<SpecChecksPanel />
						<CommentsPanel
							open={commentsOpen}
							pinned={commentsPinned}
							onClose={() => setCommentsOpen(false)}
							onTogglePin={() => setCommentsPinned((p) => !p)}
						/>
					</Box>
				</Box>
			</Box>
			<SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
			<Snackbar
				open={summaryUnseen}
				autoHideDuration={8000}
				anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
				onClose={(_event, reason) => {
					// Ignore clickaway so the notice survives its full 8s unless the
					// user acts on it.
					if (reason === "timeout") {
						useAiStore.getState().clearDocSummaryUnseen();
					}
				}}
			>
				<Alert
					severity="info"
					variant="filled"
					sx={{ alignItems: "center" }}
					action={
						<Button
							size="small"
							color="inherit"
							onClick={() => useAiStore.getState().openDocSummaryPanel()}
						>
							View
						</Button>
					}
				>
					AI summary ready{summaryTitle ? ` · ${summaryTitle}` : ""}
				</Alert>
			</Snackbar>
			<Snackbar
				open={updateToastOpen && updateTag !== null}
				anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
			>
				<Alert
					severity="info"
					variant="filled"
					sx={{ alignItems: "center" }}
					action={
						<>
							<Button
								size="small"
								color="inherit"
								onClick={() => {
									void openUrl(RELEASES_PAGE).catch(console.error);
									setUpdateToastOpen(false);
								}}
							>
								View
							</Button>
							<Button
								size="small"
								color="inherit"
								onClick={() => {
									if (updateTag) {
										localStorage.setItem("updateDismissedTag", updateTag);
									}
									setUpdateToastOpen(false);
								}}
							>
								Dismiss
							</Button>
						</>
					}
				>
					SpecLens {updateTag} is available
				</Alert>
			</Snackbar>
			<TutorialDialog />
		</ThemeProvider>
	);
}

export default App;
