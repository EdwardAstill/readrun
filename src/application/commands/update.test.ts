import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { resolveTaggedRelease } from "./update.ts";

function git(cwd: string, ...args: string[]): string {
	const result = Bun.spawnSync(["git", "-C", cwd, ...args]);
	if (!result.success) throw new Error(result.stderr.toString());
	return result.stdout.toString().trim();
}

function commit(cwd: string, message: string): string {
	git(cwd, "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
		"-c", "commit.gpgsign=false", "commit", "--allow-empty", "-m", message);
	return git(cwd, "rev-parse", "HEAD");
}

async function withRepository(testCase: (repository: string, remote: string) => Promise<void>) {
	const repository = await mkdtemp(path.join(tmpdir(), "readrun-release-test-"));
	try {
		git(repository, "init", "-b", "trunk");
		git(repository, "config", "uploadpack.allowFilter", "true");
		git(repository, "config", "tag.gpgsign", "false");
		await testCase(repository, pathToFileURL(repository).href);
	} finally {
		await rm(repository, { recursive: true, force: true });
	}
}

test("selects the highest stable version reachable from the default branch", async () => {
	await withRepository(async (repository, remote) => {
		const release = commit(repository, "release");
		git(repository, "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
			"tag", "-am", "stable release", "v0.10.0");
		commit(repository, "untagged work");
		git(repository, "tag", "v0.9.0");
		git(repository, "tag", "v0.11.0-rc.1");
		git(repository, "switch", "-c", "unmerged");
		commit(repository, "unmerged release");
		git(repository, "tag", "v1.0.0");
		git(repository, "switch", "trunk");

		expect(await resolveTaggedRelease(remote)).toEqual({ tag: "v0.10.0", commit: release });
	});
});

test("does not install the default branch when it has no stable tags", async () => {
	await withRepository(async (repository, remote) => {
		commit(repository, "prerelease");
		git(repository, "tag", "v0.1.0-rc.1");
		await expect(resolveTaggedRelease(remote)).rejects.toThrow("No tagged ReadRun release found");
	});
});

test("rr update stays a command when a folder named update exists", async () => {
	const cwd = await mkdtemp(path.join(tmpdir(), "readrun-update-cli-test-"));
	try {
		await mkdir(path.join(cwd, "update"));
		const cli = path.resolve(import.meta.dirname, "../../cli.ts");
		const result = Bun.spawnSync([process.execPath, cli, "update", "--help"], { cwd });
		expect(result.stdout.toString()).toContain("Install the latest tagged ReadRun release with Bun.");
	} finally {
		await rm(cwd, { recursive: true, force: true });
	}
});
