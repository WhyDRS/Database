import { readFile } from "node:fs/promises";
import { transferAgentCandidates } from "./extract.mjs";

const [cik, filingPath, source] = process.argv.slice(2);
if (!/^\d{1,10}$/.test(cik ?? "") || !filingPath || !source) {
  process.stderr.write("Usage: node report.mjs CIK FILING.txt SOURCE_URL\n");
  process.exitCode = 2;
} else {
  const filing = await readFile(filingPath, "utf8");
  const result = transferAgentCandidates(filing);
  process.stdout.write(JSON.stringify({ cik: cik.padStart(10, "0"), source, ...result }, null, 2) + "\n");
}
