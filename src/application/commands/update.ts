import { defineCommand } from "citty";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fail, withCommandErrors } from "./cli-helpers.ts";

const source = "github:EdwardAstill/readrun";
const remote = "https://github.com/EdwardAstill/readrun.git";
const stableTag = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

async function commandOutput(argv: string[], cwd?: string): Promise<string> {
	const child = Bun.spawn(argv, { cwd, stdout: "pipe", stderr: "pipe" });
	const [out, err, status] = await Promise.all([
		new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited,
	]);
	if (status !== 0) fail(err.trim() || `${argv[0]} exited with status ${status}`);
	return out.trim();
}

export async function resolveTaggedRelease(repository: string): Promise<{ tag: string; commit: string }> {
	if (!Bun.which("git")) fail("ReadRun updates require Git on PATH.");
	const directory = await mkdtemp(path.join(tmpdir(), "readrun-update-"));
	try {
		await commandOutput(["git", "clone", "--bare", "--filter=blob:none", "--", repository, "."], directory);
		const tags = await commandOutput(["git", "tag", "--merged", "HEAD", "--sort=-version:refname"], directory);
		const tag = tags.split(/\r?\n/).find((name) => stableTag.test(name));
		if (!tag) fail("No tagged ReadRun release found on the default branch (expected vMAJOR.MINOR.PATCH).");
		const commit = await commandOutput(["git", "rev-parse", "--verify", `refs/tags/${tag}^{commit}`], directory);
		return { tag, commit };
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}

async function requireBunGlobalInstall(): Promise<void> {
	const packages = await commandOutput([process.execPath, "pm", "ls", "-g"]);
	const globalDir = /^(.+) node_modules(?: \(\d+ installed\))?\r?$/m.exec(packages)?.[1];
	if (globalDir) {
		const installedRoot = await realpath(path.join(globalDir, "node_modules", "readrun")).catch(() => undefined);
		if (installedRoot === await realpath(path.resolve(import.meta.dirname, "../../.."))) {
			const manifest = await Bun.file(path.join(globalDir, "package.json")).json();
			const specifier = manifest.dependencies?.readrun;
			if (typeof specifier === "string" && specifier.split("#", 1)[0] === source) return;
		}
	}
	fail(`rr update only updates ReadRun installed with bun install -g ${source}. For other installs, use their installer.`);
}

export const updateCommand = defineCommand({
	meta: { name: "update", description: "Install the latest tagged ReadRun release with Bun." },
	async run() {
		await withCommandErrors(async () => {
			await requireBunGlobalInstall();
			const { tag, commit } = await resolveTaggedRelease(remote);
			console.log(`Installing ReadRun ${tag} (${commit.slice(0, 7)})`);
			const child = Bun.spawn([process.execPath, "install", "-g", `${source}#${commit}`], {
				stdin: "inherit", stdout: "inherit", stderr: "inherit",
			});
			const status = await child.exited;
			if (status !== 0) fail(`Bun could not install ReadRun ${tag}.`, status);
		});
	},
});
