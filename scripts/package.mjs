#!/usr/bin/env node
import { spawn } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { generateChanges } from "../skills/generate-changes/scripts/generate-changes.mjs";
import { parseNpmPackJson } from "./npm-pack-json.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const releaseTypes = new Set(["major", "minor", "patch"]);
// npm otherwise retries a failing or unresponsive registry silently for minutes.
export const npmRegistryArgs = ["--fetch-retries=0", "--fetch-timeout=30000"];
const npmRegistryTimeoutMs = 60_000;
const npmStatusHint = "Check https://status.npmjs.org, then retry.";

export function parsePackageArgs(args) {
  const selected = [];
  let resume = false;
  let ciPublish = false;
  let recoveryBranch = "";
  let recoveryRemote = "";

  for (const arg of args) {
    if (arg === "--ci-publish") {
      ciPublish = true;
      continue;
    }
    if (arg === "--major") {
      selected.push("major");
      continue;
    }
    if (arg === "--minor") {
      selected.push("minor");
      continue;
    }
    if (arg === "--patch") {
      selected.push("patch");
      continue;
    }
    if (arg === "--resume") {
      resume = true;
      continue;
    }
    if (arg.startsWith("--branch=")) {
      recoveryBranch = arg.slice("--branch=".length).trim();
      if (!recoveryBranch) {
        throw new Error("--branch requires a branch name.");
      }
      continue;
    }
    if (arg.startsWith("--remote=")) {
      recoveryRemote = arg.slice("--remote=".length).trim();
      if (!recoveryRemote) {
        throw new Error("--remote requires a remote name.");
      }
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      return { help: true, ciPublish, recoveryBranch: "", recoveryRemote: "", releaseType: "minor", resume: false };
    }

    throw new Error(`Unknown packaging option: ${arg}`);
  }

  const unique = [...new Set(selected)];
  if (unique.length > 1) {
    throw new Error("Choose exactly one version bump: --major, --minor, or --patch.");
  }
  if (resume && unique.length > 0) {
    throw new Error("--resume cannot be combined with a version bump.");
  }
  if (resume && ciPublish) {
    throw new Error("For CI publishing recovery, re-run the failed publish.yml workflow; --resume is for local publishing.");
  }
  if (!resume && (recoveryBranch || recoveryRemote)) {
    throw new Error("--branch and --remote may only be used with --resume.");
  }

  return { help: false, ciPublish, recoveryBranch, recoveryRemote, releaseType: unique[0] ?? "minor", resume };
}

export function usage() {
  return `Usage: npm run package -- [--major | --minor | --patch]
       npm run release -- [--major | --minor | --patch]
       npm run package -- --resume [--branch=<name>] [--remote=<name>]

Builds API docs, bumps package semver, creates an npm tarball, and publishes it.
Updates CHANGES.md from Git history before the version bump.
Commits release metadata before packaging.
Atomically pushes the release commit and annotated vX.Y.Z tag before npm publish.
Requires the current branch to match its fetched upstream before publishing.
Recovery from detached HEAD requires --branch; --remote is needed only when the remote is ambiguous.
npm run release uses --ci-publish: pushes the release tag for GitHub Actions to test and publish, without local npm login.
A version that was prepared but never reached npm is released again from the current branch instead of being bumped past.
Default bump: --minor`;
}

export function assertCiPublishUpstream(upstream, remoteUrl) {
  if (upstream.branch !== "main" || upstream.mergeRef !== "refs/heads/main" ||
      !/^(?:git@github\.com:mgscox\/sporades(?:\.git)?|https:\/\/github\.com\/mgscox\/sporades(?:\.git)?)$/.test(remoteUrl.trim())) {
    throw new Error("CI publishing requires main tracking mgscox/sporades main on GitHub.");
  }
}

export async function publishOrHandoff(ciPublish, filename, publish, log = console.log) {
  if (ciPublish) {
    log("Release queued for GitHub Actions: https://github.com/mgscox/sporades/actions/workflows/publish.yml");
    log("Publication is pending; check the completed workflow and npm registry before upgrading Hosts.");
    return;
  }
  await publish(filename);
  log(`Published ${filename}.`);
}

export function bumpVersion(version, releaseType) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    throw new Error(`Cannot bump non-semver package version: ${version}`);
  }

  const [, major, minor, patch] = match.map(Number);
  if (releaseType === "major") {
    return `${major + 1}.0.0`;
  }
  if (releaseType === "minor") {
    return `${major}.${minor + 1}.0`;
  }
  if (releaseType === "patch") {
    return `${major}.${minor}.${patch + 1}`;
  }
  throw new Error(`Unsupported release type: ${releaseType}`);
}

function compareVersions(left, right) {
  const leftMatch = /^(\d+)\.(\d+)\.(\d+)$/.exec(left);
  const rightMatch = /^(\d+)\.(\d+)\.(\d+)$/.exec(right);
  if (!leftMatch || !rightMatch) {
    throw new Error(`Cannot compare non-semver package versions: ${left} and ${right}`);
  }

  const leftParts = leftMatch.slice(1).map(Number);
  const rightParts = rightMatch.slice(1).map(Number);
  for (let index = 0; index < leftParts.length; index += 1) {
    if (leftParts[index] !== rightParts[index]) {
      return leftParts[index] - rightParts[index];
    }
  }
  return 0;
}

function isNotFoundResult(result) {
  return result.code !== 0 && /\bE404\b|404 Not Found/i.test(`${result.stdout}\n${result.stderr}`);
}

export function describeRegistryFailure(result) {
  const reason = result.timedOut
    ? `timed out after ${npmRegistryTimeoutMs / 1000}s`
    : `exited with code ${result.code ?? `signal ${result.signal}`}`;
  const detail = result.stderr.trim();
  return `npm ${reason}${detail ? `:\n${detail}` : "."}\n${npmStatusHint}`;
}

export function assertNpmAuthenticated(result) {
  if (result.code !== 0 || !result.stdout.trim()) {
    throw new Error(`Could not confirm the npm login (npm whoami): ${describeRegistryFailure(result)}`);
  }
  return result.stdout.trim();
}

// A release attempt can fail after its version reached main but before npm. That
// version is still unused, so the next release takes it instead of skipping it,
// unless the requested bump of the last published version is higher.
export function nextReleaseVersion(packageVersion, releaseType, publishedResult, packageVersionResult) {
  let releaseBase = packageVersion;
  let latestPublished = null;

  if (publishedResult.code === 0) {
    const publishedVersion = publishedResult.stdout.trim();
    if (!/^(\d+)\.(\d+)\.(\d+)$/.test(publishedVersion)) {
      throw new Error(`npm reported a non-semver package version: ${publishedVersion || "(empty)"}`);
    }
    latestPublished = publishedVersion;
    if (compareVersions(publishedVersion, packageVersion) > 0) {
      releaseBase = publishedVersion;
    }
  } else if (!isNotFoundResult(publishedResult)) {
    throw new Error(`Could not determine the current published package version: ${describeRegistryFailure(publishedResult)}`);
  }

  if (releaseBase === packageVersion && packageVersion !== latestPublished) {
    if (isNotFoundResult(packageVersionResult)) {
      const requested = latestPublished ? bumpVersion(latestPublished, releaseType) : packageVersion;
      return compareVersions(requested, packageVersion) > 0 ? requested : packageVersion;
    }
    // Only an explicit E404 may lead to reuse; an outage must not look like an absent version.
    if (packageVersionResult.code !== 0 || !packageVersionResult.stdout.trim()) {
      throw new Error(`Could not determine whether ${packageVersion} was published: ${describeRegistryFailure(packageVersionResult)}`);
    }
  }

  return bumpVersion(releaseBase, releaseType);
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: process.env,
      stdio: options.captureStdout ? ["ignore", "pipe", "inherit"] : "inherit",
    });

    let stdout = "";
    if (child.stdout) {
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
    }

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
        return;
      }
      reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
    });
  });
}

function runResult(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: options.timeoutMs,
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("error", reject);
    child.on("close", (code, signal) => {
      resolve({ code, signal, stdout, stderr, timedOut: code === null && Boolean(options.timeoutMs) });
    });
  });
}

export function parsePackedArtifact(stdout) {
  const [artifact] = parseNpmPackJson(stdout);
  return {
    filename: artifact.filename,
    integrity: artifact.integrity ?? "",
    shasum: artifact.shasum ?? "",
  };
}

export function parsePackedTarball(stdout) {
  return parsePackedArtifact(stdout).filename;
}

export function releaseTagForVersion(version) {
  if (!/^(\d+)\.(\d+)\.(\d+)$/.test(version)) {
    throw new Error(`Cannot create release tag for non-semver package version: ${version}`);
  }

  return `v${version}`;
}

export function releaseCommitMessage(tag) {
  return `Release ${tag}`;
}

export function assertCleanWorkingTree(status) {
  if (status.trim()) {
    throw new Error(`Refusing to package with a dirty working tree:\n${status.trim()}`);
  }
}

export function assertSynchronizedUpstream(branch, upstream, divergence) {
  if (!branch) {
    throw new Error("Refusing to package from a detached HEAD.");
  }
  if (!upstream) {
    throw new Error(`Refusing to package branch ${branch} without a configured upstream.`);
  }

  const match = /^(\d+)\s+(\d+)$/.exec(divergence.trim());
  if (!match) {
    throw new Error(`Could not determine divergence between ${branch} and ${upstream}.`);
  }

  const [, ahead, behind] = match.map(Number);
  if (ahead !== 0 || behind !== 0) {
    throw new Error(
      `Refusing to package because ${branch} and ${upstream} have diverged ` +
        `(ahead ${ahead}, behind ${behind}). Pull and reconcile the branch before publishing.`,
    );
  }
}

export function assertVersionNotPublished(packageName, version, result) {
  if (result.code === 0 && result.stdout.trim()) {
    throw new Error(`${packageName}@${version} already exists on npm.`);
  }
  if (!isNotFoundResult(result)) {
    throw new Error(`Could not check whether ${packageName}@${version} is published: ${describeRegistryFailure(result)}`);
  }
}

export function assertReleaseTagAvailable(tag, result) {
  if (result.code === 0) {
    throw new Error(`Git tag ${tag} already exists.`);
  }
}

export function assertRemoteReleaseTagAvailable(tag, remote, result) {
  if (result.code === 0 && result.stdout.trim()) {
    throw new Error(`Git tag ${tag} already exists on ${remote}.`);
  }
  if (result.code !== 2 && !(result.code === 0 && !result.stdout.trim())) {
    throw new Error(`Could not check Git tag ${tag} on ${remote}:\n${result.stderr.trim()}`);
  }
}

export function assertReleaseCommitOnUpstream(branch, upstream, result) {
  if (result.code !== 0) {
    throw new Error(
      `Cannot resume because release commit ${branch} is not contained in ${upstream}. ` +
        "Reconcile the branch before retrying; npm will not be changed.",
    );
  }
}

export function detachedReleaseUpstream(remotes, pushDefault, branchName, requestedRemote = "") {
  const available = remotes.map((remote) => remote.trim()).filter(Boolean);
  if (!branchName) {
    throw new Error("Detached recovery requires --branch=<name>.");
  }
  const remote = requestedRemote || pushDefault || (available.includes("origin") ? "origin" : available.length === 1 ? available[0] : "");
  if (!remote) {
    throw new Error("Cannot resume from detached HEAD without an unambiguous Git remote.");
  }
  if (!available.includes(remote)) {
    throw new Error(`Cannot resume because Git remote ${remote} is not configured.`);
  }

  return {
    branch: "HEAD",
    mergeRef: `refs/heads/${branchName}`,
    remote,
    upstream: `${remote}/${branchName}`,
  };
}

export function assertPublishedArtifactMatches(packageName, version, publishedResult, packedArtifact) {
  if (isNotFoundResult(publishedResult)) {
    return false;
  }
  if (publishedResult.code !== 0) {
    throw new Error(`Could not verify ${packageName}@${version} before resuming: ${describeRegistryFailure(publishedResult)}`);
  }

  let published;
  try {
    published = JSON.parse(publishedResult.stdout);
  } catch {
    throw new Error(`npm returned invalid artifact metadata for ${packageName}@${version}.`);
  }

  if (!packedArtifact.shasum || !packedArtifact.integrity) {
    throw new Error("npm pack did not provide shasum and integrity metadata required for recovery.");
  }
  const publishedShasum = published.shasum ?? published["dist.shasum"] ?? published.dist?.shasum;
  const publishedIntegrity = published.integrity ?? published["dist.integrity"] ?? published.dist?.integrity;
  if (publishedShasum !== packedArtifact.shasum || publishedIntegrity !== packedArtifact.integrity) {
    throw new Error(
      `Refusing to resume because ${packageName}@${version} does not match the exact local release artifact.`,
    );
  }
  return true;
}

export function assertReleaseTagTargetsHead(tag, head, tagTarget) {
  if (head.trim() !== tagTarget.trim()) {
    throw new Error(`Git tag ${tag} does not target the current release commit.`);
  }
}

function runNpmRegistry(args) {
  return runResult("npm", [...args, ...npmRegistryArgs], { timeoutMs: npmRegistryTimeoutMs });
}

async function confirmNpmLogin() {
  const user = assertNpmAuthenticated(await runNpmRegistry(["whoami"]));
  console.log(`npm user: ${user}`);
}

async function readReleaseUpstream(options = {}) {
  const currentBranch = (await run("git", ["branch", "--show-current"], { captureStdout: true })).trim();
  if (!currentBranch) {
    if (!options.allowDetached) {
      assertSynchronizedUpstream(branch, "", "0 0");
    }
    const remotes = (await run("git", ["remote"], { captureStdout: true })).trim().split("\n");
    const pushDefaultResult = await runResult("git", ["config", "--get", "remote.pushDefault"]);
    const pushDefault = pushDefaultResult.code === 0 ? pushDefaultResult.stdout.trim() : "";
    const branchCheck = options.recoveryBranch
      ? await runResult("git", ["check-ref-format", "--branch", options.recoveryBranch])
      : { code: 1 };
    if (branchCheck.code !== 0) {
      throw new Error("Detached recovery requires a valid --branch=<name>.");
    }
    return detachedReleaseUpstream(remotes, pushDefault, options.recoveryBranch, options.recoveryRemote);
  }

  const remoteResult = await runResult("git", ["config", "--get", `branch.${currentBranch}.remote`]);
  const mergeResult = await runResult("git", ["config", "--get", `branch.${currentBranch}.merge`]);
  const remote = remoteResult.code === 0 ? remoteResult.stdout.trim() : "";
  const mergeRef = mergeResult.code === 0 ? mergeResult.stdout.trim() : "";
  const upstream = remote && mergeRef ? `${remote}/${mergeRef.replace(/^refs\/heads\//, "")}` : "";
  if (!remote || remote === "." || !mergeRef.startsWith("refs/heads/")) {
    assertSynchronizedUpstream(currentBranch, "", "0 0");
  }
  if (options.recoveryBranch && mergeRef !== `refs/heads/${options.recoveryBranch}`) {
    throw new Error(`Configured upstream does not match --branch=${options.recoveryBranch}.`);
  }
  if (options.recoveryRemote && remote !== options.recoveryRemote) {
    throw new Error(`Configured upstream does not match --remote=${options.recoveryRemote}.`);
  }

  return { branch: currentBranch, mergeRef, remote, upstream };
}

export function applyPackageVersion(packageJson, packageLock, nextVersion) {
  releaseTagForVersion(nextVersion);
  packageJson.version = nextVersion;
  packageLock.version = nextVersion;
  if (packageLock.packages?.[""]) {
    packageLock.packages[""].version = nextVersion;
  }
}

async function updatePackageVersion(nextVersion) {
  const packageJsonPath = path.join(repoRoot, "package.json");
  const packageLockPath = path.join(repoRoot, "package-lock.json");
  const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));

  const packageLock = JSON.parse(await readFile(packageLockPath, "utf8"));
  applyPackageVersion(packageJson, packageLock, nextVersion);

  await writeFile(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
  await writeFile(packageLockPath, `${JSON.stringify(packageLock, null, 2)}\n`);

  return nextVersion;
}

async function readPackageJson() {
  return JSON.parse(await readFile(path.join(repoRoot, "package.json"), "utf8"));
}

export function remoteTagTarget(tag, result) {
  if (result.code !== 0) {
    throw new Error(`Could not inspect Git tag ${tag} on the configured remote:\n${result.stderr.trim()}`);
  }

  const entries = result.stdout
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(/\s+/, 2));
  const peeled = entries.find(([, ref]) => ref === `refs/tags/${tag}^{}`);
  const direct = entries.find(([, ref]) => ref === `refs/tags/${tag}`);
  return peeled?.[0] ?? direct?.[0] ?? null;
}

async function inspectLocalReleaseTag(releaseTag, head) {
  const existingTag = await runResult("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${releaseTag}`]);
  if (existingTag.code !== 0) {
    return false;
  }

  const tagTarget = await run("git", ["rev-parse", `${releaseTag}^{}`], { captureStdout: true });
  assertReleaseTagTargetsHead(releaseTag, head, tagTarget);
  return true;
}

// Returns the remote tag object that an unpublished version's new release may
// replace, or null if there is none. Anything but the tag its earlier
// preparation made on main is left for a person to inspect.
async function inspectUnpublishedReleaseTag(releaseTag, releaseUpstream, remoteTag) {
  if (remoteTag.code === 2) return null;
  const tagObject = remoteTag.stdout.trim().split(/\s+/)[0];
  if (remoteTag.code !== 0 || !tagObject) {
    throw new Error(`Could not check Git tag ${releaseTag} on ${releaseUpstream.remote}:\n${remoteTag.stderr.trim()}`);
  }
  const local = await runResult("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${releaseTag}`]);
  const type = await runResult("git", ["cat-file", "-t", tagObject]);
  const subject = await runResult("git", ["log", "-1", "--pretty=%s", `${tagObject}^{commit}`]);
  const onUpstream = await runResult("git", ["merge-base", "--is-ancestor", `${tagObject}^{commit}`, releaseUpstream.upstream]);
  if (local.stdout.trim() !== tagObject || type.stdout.trim() !== "tag" ||
      subject.stdout.trim() !== releaseCommitMessage(releaseTag) || onUpstream.code !== 0) {
    throw new Error(`Git tag ${releaseTag} is not an unpublished release prepared on ${releaseUpstream.upstream}; inspect it before retrying.`);
  }
  return tagObject;
}

async function resumeRelease(packageJson, options) {
  const releaseTag = releaseTagForVersion(packageJson.version);
  const status = await run("git", ["status", "--porcelain=v1"], { captureStdout: true });
  assertCleanWorkingTree(status);
  const releaseUpstream = await readReleaseUpstream({
    allowDetached: true,
    recoveryBranch: options.recoveryBranch,
    recoveryRemote: options.recoveryRemote,
  });
  await run("git", ["fetch", "--tags", releaseUpstream.remote]);

  const head = (await run("git", ["rev-parse", "HEAD"], { captureStdout: true })).trim();
  const subject = (await run("git", ["log", "-1", "--pretty=%s"], { captureStdout: true })).trim();
  if (subject !== releaseCommitMessage(releaseTag)) {
    throw new Error(`Cannot resume because HEAD is not ${releaseCommitMessage(releaseTag)}.`);
  }
  const contained = await runResult("git", ["merge-base", "--is-ancestor", "HEAD", releaseUpstream.upstream]);
  let pushReleaseCommit = false;
  if (contained.code !== 0) {
    const upstreamContained = await runResult("git", [
      "merge-base",
      "--is-ancestor",
      releaseUpstream.upstream,
      "HEAD",
    ]);
    assertReleaseCommitOnUpstream(releaseUpstream.branch, releaseUpstream.upstream, upstreamContained);
    pushReleaseCommit = true;
  }

  const packOutput = await run("npm", ["pack", "--json"], { captureStdout: true });
  const artifact = parsePackedArtifact(packOutput);
  try {
    const hasLocalTag = await inspectLocalReleaseTag(releaseTag, head);
    const remoteTagResult = await runResult("git", [
      "ls-remote",
      "--tags",
      releaseUpstream.remote,
      `refs/tags/${releaseTag}`,
      `refs/tags/${releaseTag}^{}`,
    ]);
    const remoteTarget = remoteTagTarget(releaseTag, remoteTagResult);
    if (remoteTarget) {
      assertReleaseTagTargetsHead(releaseTag, head, remoteTarget);
    }

    const published = await runNpmRegistry([
      "view",
      `${packageJson.name}@${packageJson.version}`,
      "dist.shasum",
      "dist.integrity",
      "--json",
    ]);
    const alreadyPublished = assertPublishedArtifactMatches(
      packageJson.name,
      packageJson.version,
      published,
      artifact,
    );
    if (!hasLocalTag) {
      await run("git", ["tag", "--annotate", releaseTag, "--message", releaseCommitMessage(releaseTag)]);
    }
    if (pushReleaseCommit) {
      await run("git", [
        "push",
        "--atomic",
        releaseUpstream.remote,
        `HEAD:${releaseUpstream.mergeRef}`,
        `refs/tags/${releaseTag}`,
      ]);
    } else if (!remoteTarget) {
      await run("git", ["push", releaseUpstream.remote, `refs/tags/${releaseTag}`]);
    }

    if (!alreadyPublished) {
      await confirmNpmLogin();
      await run("npm", ["publish", artifact.filename]);
    }

    console.log(`Verified ${packageJson.name}@${packageJson.version}.`);
    console.log(`Release commit and ${releaseTag} are synchronized with ${releaseUpstream.remote}.`);
  } finally {
    await rm(path.join(repoRoot, artifact.filename), { force: true });
  }
}

export async function packageForNpm(args = process.argv.slice(2), { commitTrailer = "" } = {}) {
  const options = parsePackageArgs(args);
  if (options.help) {
    console.log(usage());
    return;
  }

  if (!releaseTypes.has(options.releaseType)) {
    throw new Error(`Unsupported release type: ${options.releaseType}`);
  }

  const packageJson = await readPackageJson();

  if (options.resume) {
    await resumeRelease(packageJson, options);
    return;
  }
  if (!options.ciPublish) await confirmNpmLogin();
  const status = await run("git", ["status", "--porcelain=v1"], { captureStdout: true });
  assertCleanWorkingTree(status);
  const releaseUpstream = await readReleaseUpstream();
  if (options.ciPublish) {
    const remoteUrl = await run("git", ["remote", "get-url", "--push", releaseUpstream.remote], { captureStdout: true });
    assertCiPublishUpstream(releaseUpstream, remoteUrl);
  }
  await run("git", ["fetch", "--tags", releaseUpstream.remote]);
  const divergence = await run(
    "git",
    ["rev-list", "--left-right", "--count", `HEAD...${releaseUpstream.upstream}`],
    { captureStdout: true },
  );
  assertSynchronizedUpstream(releaseUpstream.branch, releaseUpstream.upstream, divergence);
  const currentPublished = await runNpmRegistry(["view", packageJson.name, "version"]);
  const packageVersionPublished = await runNpmRegistry(["view", `${packageJson.name}@${packageJson.version}`, "version", "--prefer-online"]);
  const nextVersion = nextReleaseVersion(packageJson.version, options.releaseType, currentPublished, packageVersionPublished);
  const reusesVersion = nextVersion === packageJson.version;
  const releaseTag = releaseTagForVersion(nextVersion);

  console.log(reusesVersion
    ? `Packaging ${packageJson.name}@${nextVersion} again: it was prepared but never published, so the version is not bumped...`
    : `Packaging ${packageJson.name}@${nextVersion} with a ${options.releaseType} version bump...`);
  const published = await runNpmRegistry(["view", `${packageJson.name}@${nextVersion}`, "version"]);
  assertVersionNotPublished(packageJson.name, nextVersion, published);
  const remoteTag = await runResult("git", [
    "ls-remote",
    "--exit-code",
    "--tags",
    releaseUpstream.remote,
    `refs/tags/${releaseTag}`,
  ]);
  const replacedTag = reusesVersion ? await inspectUnpublishedReleaseTag(releaseTag, releaseUpstream, remoteTag) : null;
  if (!replacedTag) {
    const existingTag = await runResult("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${releaseTag}`]);
    assertReleaseTagAvailable(releaseTag, existingTag);
    assertRemoteReleaseTagAvailable(releaseTag, releaseUpstream.remote, remoteTag);
  }

  await run("npm", ["run", "docs:api"]);
  await generateChanges({ releaseVersion: nextVersion });
  console.log("Updated CHANGES.md.");
  await updatePackageVersion(nextVersion);
  console.log(`Version bumped to ${nextVersion}.`);
  await run("npm", ["run", "build"]);
  console.log("Rebuilt packaged files with baked CLI version.");
  await run("git", ["add", "--", "package.json", "package-lock.json", "CHANGES.md", "docs/api", "src/cli/cli-version.ts", "dist", "bin"]);
  // Releasing an unpublished version again may change no metadata, but still needs its own release commit.
  await run("git", ["commit", ...(reusesVersion ? ["--allow-empty"] : []), "--message", releaseCommitMessage(releaseTag), ...(commitTrailer ? ["--message", commitTrailer] : [])]);
  const packOutput = await run("npm", ["pack", "--json"], { captureStdout: true });
  const artifact = parsePackedArtifact(packOutput);
  try {
    if (replacedTag) {
      // The build takes minutes. Look again, so a tag never moves once its version is on npm.
      assertVersionNotPublished(packageJson.name, nextVersion,
        await runNpmRegistry(["view", `${packageJson.name}@${nextVersion}`, "version", "--prefer-online"]));
    }
    await run("git", ["tag", "--annotate", ...(replacedTag ? ["--force"] : []), releaseTag, "--message", releaseCommitMessage(releaseTag)]);
    await run("git", [
      "push",
      "--atomic",
      // Replace only the exact tag inspected above. The branch push stays fast-forward only.
      ...(replacedTag ? [`--force-with-lease=refs/tags/${releaseTag}:${replacedTag}`] : []),
      releaseUpstream.remote,
      `HEAD:${releaseUpstream.mergeRef}`,
      `refs/tags/${releaseTag}`,
    ]);
    await publishOrHandoff(options.ciPublish, artifact.filename, filename => run("npm", ["publish", filename]));
    console.log(`Created release tag ${releaseTag}.`);
    console.log(`Pushed the release commit and ${releaseTag} to ${releaseUpstream.remote}.`);
  } finally {
    await rm(path.join(repoRoot, artifact.filename), { force: true });
  }
  return releaseTag;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  packageForNpm().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
