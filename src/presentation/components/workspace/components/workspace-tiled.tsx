import { useWorkspaceState } from "@/presentation/components/workspace/hooks/use-workspace";
import { WorkspaceLayout } from "@/presentation/components/workspace/ui/workspace-layout";

export function WorkspaceTiled() {
 const state = useWorkspaceState();
 return <WorkspaceLayout node={state.tiled} className="relative" />;
}
