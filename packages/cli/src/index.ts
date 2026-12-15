import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  PLATFORM_ORDER,
  compareDriftLocal,
  createReceiptFileName,
  findDuplicatePairs,
  injectDisclosureMetadata,
  parseImageMetadata,
  type DisclosureOptions,
  type PlatformId,
  type SlotType,
} from "@skulint/core";
import { decodeImagePixels, lintImageFile } from "./decode";

const CLI_VERSION = "0.1.0";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

function printHelp() {
  console.log(`SKULint CLI v${CLI_VERSION} — Local pre-flight compliance linter for e-commerce product images

Usage:
  skulint <file-or-dir...> [options]
  skulint inject <file> [options]
  skulint drift <original> <generated> [options]

Lint Options:
  -p, --platform <list>   Comma-separated platforms: ${PLATFORM_ORDER.join(",")} (default: all 5)
  -s, --slot <slot>       Image slot: main | secondary (default: main)
  -r, --report <path>     Write full JSON audit report to file
  --json                  Print JSON report to stdout
  --fail-on-warning       Exit with code 1 on warnings as well as errors
  -v, --version           Print CLI version
  -h, --help              Show this help message

Inject Options (lossless local XMP/IPTC AI disclosure):
  --synthetic-performer   Write Amazon contains-synthetic-performer XMP tag
  --digital-source <type> compositeSynthetic | trainedAlgorithmicMedia | algorithmicMedia
  -o, --out <path>        Output path for disclosed image (default: <name>.disclosed.<ext>)
  --receipt <path>        Output path for SHA-256 compliance receipt JSON

Drift Options (local AI fidelity & CIEDE2000 color shift comparison):
  --max-delta-e <number>  Exit with code 1 when ΔE00 exceeds threshold (default: 10)
  --json                  Print JSON drift report to stdout
`);
}

function parsePlatforms(raw: string): PlatformId[] {
  const valid = new Set<string>(PLATFORM_ORDER);
  const parsed = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (parsed.length === 0) return [...PLATFORM_ORDER];
  for (const item of parsed) {
    if (!valid.has(item)) {
      throw new Error(`Unknown platform "${item}". Valid platforms: ${PLATFORM_ORDER.join(", ")}`);
    }
  }
  return parsed as PlatformId[];
}

async function expandTargets(targets: string[]): Promise<string[]> {
  const files: string[] = [];
  for (const target of targets) {
    const resolved = path.resolve(target);
    const info = await stat(resolved);
    if (info.isDirectory()) {
      const entries = await readdir(resolved, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (IMAGE_EXTENSIONS.has(ext)) {
          files.push(path.join(resolved, entry.name));
        }
      }
    } else if (info.isFile()) {
      files.push(resolved);
    }
  }
  return files.sort();
}

async function runInject(args: string[]) {
  let filePath = "";
  let outPath = "";
  let receiptPath = "";
  const options: DisclosureOptions = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    if (arg === "--synthetic-performer") {
      options.amazonSyntheticPerformer = true;
    } else if (arg === "--digital-source") {
      const val = args[++i];
      if (
        val === "compositeSynthetic" ||
        val === "trainedAlgorithmicMedia" ||
        val === "algorithmicMedia"
      ) {
        options.digitalSourceType = val;
      } else {
        throw new Error(`Invalid --digital-source value: ${val ?? ""}`);
      }
    } else if (arg === "-o" || arg === "--out") {
      outPath = args[++i] ?? "";
    } else if (arg === "--receipt") {
      receiptPath = args[++i] ?? "";
    } else if (!arg.startsWith("-") && !filePath) {
      filePath = arg;
    }
  }

  if (!filePath) {
    throw new Error("Please specify an image file to inject metadata into.");
  }
  if (!options.amazonSyntheticPerformer && !options.digitalSourceType) {
    options.amazonSyntheticPerformer = true;
    options.digitalSourceType = "compositeSynthetic";
  }

  const resolved = path.resolve(filePath);
  const raw = await readFile(resolved);
  const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const meta = parseImageMetadata(bytes);

  const result = await injectDisclosureMetadata({
    bytes,
    fileName: path.basename(resolved),
    format: meta.format,
    options,
  });

  const ext = meta.format === "jpeg" ? ".jpg" : ".png";
  const base = path.basename(resolved, path.extname(resolved));
  const finalOut = outPath
    ? path.resolve(outPath)
    : path.join(path.dirname(resolved), `${base}.disclosed${ext}`);
  const finalReceipt = receiptPath
    ? path.resolve(receiptPath)
    : path.join(path.dirname(finalOut), createReceiptFileName(path.basename(finalOut)));

  await writeFile(finalOut, result.bytes);
  await writeFile(finalReceipt, JSON.stringify(result.receipt, null, 2), "utf8");

  console.log(`Disclosed image written: ${finalOut}`);
  console.log(`Compliance receipt written: ${finalReceipt}`);
  console.log(`SHA-256: ${result.receipt.file.sha256}`);
}

async function runLint(args: string[]) {
  let platforms: PlatformId[] = [...PLATFORM_ORDER];
  let slot: SlotType = "main";
  let reportPath = "";
  let jsonOutput = false;
  let failOnWarning = false;
  const targets: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    if (arg === "-p" || arg === "--platform") {
      platforms = parsePlatforms(args[++i] ?? "");
    } else if (arg === "-s" || arg === "--slot") {
      const value = args[++i];
      if (value !== "main" && value !== "secondary") {
        throw new Error(`Invalid --slot "${value ?? ""}". Expected "main" or "secondary".`);
      }
      slot = value;
    } else if (arg === "-r" || arg === "--report") {
      reportPath = args[++i] ?? "";
    } else if (arg === "--json") {
      jsonOutput = true;
    } else if (arg === "--fail-on-warning") {
      failOnWarning = true;
    } else if (arg === "-h" || arg === "--help") {
      printHelp();
      return;
    } else if (!arg.startsWith("-")) {
      targets.push(arg);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (targets.length === 0) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  const files = await expandTargets(targets);
  if (files.length === 0) {
    throw new Error("No supported image files found in the specified target(s).");
  }

  const results = [];
  for (const filePath of files) {
    const res = await lintImageFile({
      filePath,
      platforms,
      slot,
      batchCount: files.length,
    });
    results.push(res);
  }

  const duplicatePairs =
    results.length >= 2
      ? findDuplicatePairs(
          results.map((r) => ({
            fileName: r.report.fileName,
            embedding: r.embedding,
          })),
          0.9,
        )
      : [];

  const summary = {
    tool: "SKULint",
    platforms,
    slot,
    totalFiles: results.length,
    reports: results.map((r) => r.report),
    duplicatePairs,
  };

  if (reportPath) {
    const resolvedReport = path.resolve(reportPath);
    await writeFile(resolvedReport, JSON.stringify(summary, null, 2), "utf8");
  }

  if (jsonOutput) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    for (const { report } of results) {
      const errors = report.issues.filter((i) => i.severity === "error");
      const warnings = report.issues.filter((i) => i.severity === "warning");
      const statusTag =
        report.overallStatus === "pass"
          ? "PASS"
          : report.overallStatus === "warning"
            ? "WARN"
            : "FAIL";
      const platformBreakdown = report.platformSummaries
        .map((s) => `${s.platform} ${s.passedRules}/${s.evaluatedRules}`)
        .join(", ");
      console.log(
        `[${statusTag}] ${report.fileName} — ${platformBreakdown} passed (${errors.length} errors, ${warnings.length} warnings, ${report.dimensions.width}x${report.dimensions.height})`,
      );
      for (const issue of report.issues) {
        if (issue.severity === "pass") continue;
        console.log(
          `  - [${issue.severity.toUpperCase()}] (${issue.platform}) ${issue.ruleId}: ${issue.title} — ${issue.message}`,
        );
      }
    }

    if (duplicatePairs.length > 0) {
      console.log("\nBatch duplicate angle warnings (>90% similarity):");
      for (const pair of duplicatePairs) {
        console.log(
          `  - ${pair.aName} <-> ${pair.bName} (${(pair.similarity * 100).toFixed(1)}% similar)`,
        );
      }
    }

    if (reportPath) {
      console.log(`\nReport saved to ${path.resolve(reportPath)}`);
    }
  }

  const hasErrors = results.some((r) =>
    r.report.issues.some((i) => i.severity === "error"),
  );
  const hasWarnings = results.some((r) =>
    r.report.issues.some((i) => i.severity === "warning"),
  );
  if (hasErrors || (failOnWarning && hasWarnings)) {
    process.exitCode = 1;
  }
}

async function runDrift(args: string[]) {
  let jsonOutput = false;
  let maxDeltaE = 10;
  const positional: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    if (arg === "--json") {
      jsonOutput = true;
    } else if (arg === "--max-delta-e") {
      const parsed = Number(args[++i]);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error("--max-delta-e must be a positive number.");
      }
      maxDeltaE = parsed;
    } else if (arg === "-h" || arg === "--help") {
      printHelp();
      return;
    } else if (!arg.startsWith("-")) {
      positional.push(arg);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  const [origPath, genPath] = positional;
  if (!origPath || !genPath) {
    throw new Error("Usage: skulint drift <original-photo> <ai-generated-photo> [--json]");
  }

  const [orig, gen] = await Promise.all([
    decodeImagePixels(origPath),
    decodeImagePixels(genPath),
  ]);
  const drift = compareDriftLocal(orig.pixels, gen.pixels);

  const output = {
    tool: "SKULint",
    mode: "local_drift",
    original: orig.fileName,
    generated: gen.fileName,
    maxDeltaE,
    passed: drift.deltaE <= maxDeltaE,
    ...drift,
  };

  if (jsonOutput) {
    console.log(JSON.stringify(output, null, 2));
  } else {
    const statusTag =
      drift.colorSeverity === "pass"
        ? "PASS"
        : drift.colorSeverity === "warning"
          ? "WARN"
          : "FAIL";
    console.log(`[${statusTag}] AI Drift Diff: ${orig.fileName} -> ${gen.fileName}`);
    console.log(
      `  - Color Drift (CIEDE2000 ΔE00): ${drift.deltaE.toFixed(2)} (threshold <= ${maxDeltaE})`,
    );
    console.log(
      `  - Dominant RGB: (${drift.originalDominantRgb.join(",")}) -> (${drift.generatedDominantRgb.join(",")})`,
    );
    console.log(
      `  - Structural Similarity: ${(drift.structuralSimilarity * 100).toFixed(1)}%`,
    );
    console.log(
      `  - Subject Fill Ratio: ${(drift.originalFillRatio * 100).toFixed(1)}% -> ${(drift.generatedFillRatio * 100).toFixed(1)}% (delta ${(drift.fillRatioDelta * 100).toFixed(1)}%)`,
    );
  }

  if (drift.deltaE > maxDeltaE) {
    process.exitCode = 1;
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === "-h" || args[0] === "--help") {
    printHelp();
    return;
  }
  if (args[0] === "-v" || args[0] === "--version") {
    console.log(CLI_VERSION);
    return;
  }
  if (args[0] === "inject") {
    await runInject(args.slice(1));
  } else if (args[0] === "drift") {
    await runDrift(args.slice(1));
  } else {
    await runLint(args);
  }
}

main().catch((error: unknown) => {
  console.error(
    `SKULint error: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
