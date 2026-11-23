/**
 * Drop preview overlay for a stack, rendered while a view is dragged over
 * it — shows where the view will land BEFORE it drops (ported from
 * tiling-tabs): center = tab into the stack, edges = split at that edge.
 */

import { cn } from "@/presentation/components/ui/cn";
import type { DropEdge } from "@/presentation/components/workspace/lib/drop-edge";

export interface WorkspaceDropOverlayProps {
  edge: DropEdge;
}

export function WorkspaceDropOverlay({ edge }: WorkspaceDropOverlayProps) {
  return (
    <div
      aria-hidden="true"
      data-drop-edge={edge}
      className={cn(
        "pointer-events-none absolute z-20 border-2 border-primary bg-primary/10",
        edge === "center" && "inset-1",
        edge === "left" && "inset-y-1 left-1 w-1/2",
        edge === "right" && "inset-y-1 right-1 w-1/2",
        edge === "top" && "inset-x-1 top-1 h-1/2",
        edge === "bottom" && "inset-x-1 bottom-1 h-1/2",
      )}
    />
  );
}
