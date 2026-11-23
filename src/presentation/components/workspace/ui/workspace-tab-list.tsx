/**
 * Tab strip for a single stack. Fully placement-agnostic: it reads its stack
 * from workspace state and works the same inside a split, a floating window,
 * or a popout.
 */

import * as React from "react";

import { cn } from "@/presentation/components/ui/cn";
import { Tabs, TabsList, TabsTrigger } from "@/presentation/components/ui/Tabs";
import {
  useWorkspaceDispatch,
  useWorkspaceState,
} from "@/presentation/components/workspace/hooks/use-workspace";
import { useWorkspaceDrag } from "@/presentation/components/workspace/hooks/use-workspace-drag";

export interface WorkspaceTabListProps
  extends React.HTMLAttributes<HTMLDivElement> {
  stackId: string;
}

export function WorkspaceTabList({
  stackId,
  className,
  children,
  ...props
}: WorkspaceTabListProps) {
  const state = useWorkspaceState();
  const dispatch = useWorkspaceDispatch();
  const dragContext = useWorkspaceDrag();

  const stack = state.stacks[stackId];
  const strip = React.useRef<HTMLDivElement>(null);
  const selected = React.useRef<HTMLDivElement>(null);
  const selectedId = stack?.activeViewId;
  React.useLayoutEffect(() => {
    const viewport = strip.current;
    const tab = selected.current;
    if (!viewport || !tab || viewport.scrollWidth <= viewport.clientWidth) return;
    // Scroll this strip only; moving focus or a scrollable ancestor would disrupt the view.
    const bounds = viewport.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    if (rect.left < bounds.left) viewport.scrollLeft += rect.left - bounds.left;
    else if (rect.right > bounds.right) viewport.scrollLeft += rect.right - bounds.right;
  }, [selectedId]);
  if (!stack) return null;

  function startDrag(event: React.DragEvent<HTMLDivElement>, viewId: string) {
    if (!dragContext) return;
    dragContext.beginDrag(
      { viewId, sourceStackId: stackId },
      event.dataTransfer,
    );
  }

  return (
    <Tabs
      value={stack.activeViewId}
      onValueChange={(viewId) => {
        if (typeof viewId === "string") dispatch({ type: "view/activate", viewId });
      }}
      className="min-h-0 min-w-0 flex-1 gap-0"
    >
      <div ref={strip} className="flex h-9 shrink-0 items-center overflow-x-auto border-b px-1 [scrollbar-width:none]">
        <TabsList aria-label={`${stackId} pane tabs`} className={cn("w-max shrink-0", className)} {...props}>
          {stack.viewIds.map((viewId) => {
            const view = state.views[viewId];
            if (!view) return null;
            const active = stack.activeViewId === viewId;
            const focusStack = active && state.activeStackId !== stackId
              ? () => dispatch({ type: "view/activate", viewId })
              : undefined;
            return (
              <div
                key={viewId}
                ref={active ? selected : undefined}
                draggable
                onDragStart={(event) => startDrag(event, viewId)}
                onDragEnd={() => dragContext?.endDrag()}
                className="group relative flex h-full shrink-0 items-center"
              >
                <TabsTrigger
                  value={viewId}
                  title={view.title}
                  onFocus={focusStack}
                  onClick={focusStack}
                  className={cn("max-w-48", view.closable !== false && "pr-7")}
                >
                  <span className="truncate">{view.title}</span>
                </TabsTrigger>
                {view.closable !== false && <button
                  type="button"
                  aria-label={`Close ${view.title}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    dispatch({ type: "view/close", viewId });
                  }}
                  className={cn(
                    "absolute top-1/2 right-1.5 -translate-y-1/2 flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground/60",
                    "opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100",
                    "hover:bg-accent hover:text-foreground",
                    active && "opacity-70",
                  )}
                >
                  ×
                </button>}
              </div>
            );
          })}
        </TabsList>
      </div>
      {children}
    </Tabs>
  );
}
