import type React from "react";
import type { ReactNode } from "react";

import type { Navigation } from "../../domain/navigation/model.ts";
import { READRUN_WIKIGRAPH_URL } from "../../shared/paths.ts";
import type {
	ResourceBrowserEntry,
	ShellPage,
	TocItem,
} from "../contracts.ts";
import { SidebarProvider } from "../components/ui/Sidebar.tsx";
import { Button, buttonVariants } from "../components/ui/Button.tsx";
import { PageNavPanel } from "./PageNavPanel.tsx";
import { TocPanel } from "./TocPanel.tsx";
import { ResourcePanel } from "./ResourcePanel.tsx";
import { BookOpen, FolderOpen, Network, Search, Settings, X } from "lucide-react";

export interface ReadrunShellProps {
	navigation: Navigation;
	page: ShellPage;
	siteTitle?: string;
	searchEnabled?: boolean;
	settingsEnabled?: boolean;
	mainContent: ReactNode;
	tocItems?: readonly TocItem[];
	pageMeta?: ReactNode;
	resources?: readonly ResourceBrowserEntry[];
}

export function ReadrunShell(props: ReadrunShellProps): React.JSX.Element {
	return (
		<SidebarProvider className="readrun-shell flex h-dvh min-h-0 flex-col overflow-hidden" data-readrun-root="true">
			<header data-workspace-chrome className="flex h-10 min-w-0 shrink-0 items-center gap-2 border-b bg-background px-2">
				<BookOpen className="size-6 shrink-0" aria-hidden="true" />
				<span className="min-w-0 flex-1 truncate text-sm font-medium">{props.siteTitle ?? "Readrun"}</span>
				{props.searchEnabled ? <Button variant="outline" data-open-overlay="command-palette-overlay">
					<Search aria-hidden="true" />Search
				</Button> : null}
			</header>
			<div className="flex min-h-0 min-w-0 flex-1">
				<nav data-workspace-chrome aria-label="Workspace navigation" className="flex w-12 shrink-0 flex-col items-center gap-1 border-r bg-muted/20 py-2">
					<Button variant="ghost" size="icon" data-open-overlay="files-overlay" aria-controls="files-overlay" aria-expanded={false} aria-label="Files" title="Files">
						<FolderOpen aria-hidden="true" />
					</Button>
					<a href={READRUN_WIKIGRAPH_URL} target="readrun-tab" rel="noopener"
						className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Open wikigraph in a new tab" title="Graph">
						<Network aria-hidden="true" />
					</a>
					{props.settingsEnabled ? <Button variant="ghost" size="icon" className="mt-auto" data-open-overlay="settings-overlay" aria-label="Settings" title="Settings">
						<Settings aria-hidden="true" />
					</Button> : null}
				</nav>
				<div className="readrun-content flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto p-4">
					<div className="readrun-layout mx-auto w-full max-w-(--readrun-content-width)">
						<section className="readrun-article min-w-0">
							{props.mainContent}
							{props.pageMeta}
						</section>
					</div>
				</div>
			</div>
			<NavigationDialog id="files-overlay" title="Files">
				<PageNavPanel navigation={props.navigation} currentUrl={props.page.url} />
			</NavigationDialog>
			<NavigationDialog id="outline-overlay" title="Outline">
				<div id="toc-sidebar-slot">
					{props.tocItems?.length ? <TocPanel items={props.tocItems} /> : <p className="p-4 text-sm text-muted-foreground">No headings on this page</p>}
				</div>
			</NavigationDialog>
			<NavigationDialog id="resources-overlay" title="Resources">
				<ResourcePanel resources={props.resources ?? []} />
			</NavigationDialog>
			<div
				data-island="shell-dialogs"
				data-search-enabled={props.searchEnabled === true}
				data-settings-enabled={props.settingsEnabled === true}
			/>
			{props.searchEnabled ? <div data-island="page-search" /> : null}
		</SidebarProvider>
	);
}

function NavigationDialog(props: { id: string; title: string; children: ReactNode }): React.JSX.Element {
	return (
		<dialog id={props.id} data-navigation-dialog aria-labelledby={`${props.id}-title`}
			className={`fixed w-[calc(100%-2rem)] overflow-y-auto border bg-popover p-0 text-sm text-popover-foreground backdrop:bg-black/10 backdrop:backdrop-blur-xs ${
				props.id === "files-overlay"
					? "inset-y-0 left-0 m-0 h-svh max-h-none max-w-sm rounded-r-xl border-l-0"
					: "inset-0 m-auto max-h-[80svh] max-w-xl rounded-xl"
			}`}>
			<div className="flex items-center justify-between gap-2 border-b px-4 py-2">
				<h2 id={`${props.id}-title`} className="text-base font-medium">{props.title}</h2>
				<Button variant="ghost" size="icon-sm" data-close-navigation-dialog aria-label={`Close ${props.title}`}><X aria-hidden="true" /></Button>
			</div>
			{props.children}
		</dialog>
	);
}
