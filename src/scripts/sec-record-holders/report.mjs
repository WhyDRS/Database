import { readFile } from "node:fs/promises";
import { recordHolderCandidates } from "./extract.mjs";

const [company, ticker, filingPath, source] = process.argv.slice(2);
if (!company || !ticker || !filingPath || !source) {
  process.stderr.write("Usage: node report.mjs COMPANY TICKER FILING.txt SOURCE_URL\n");
  process.exitCode = 2;
} else {
  const text = await readFile(filingPath, "utf8");
  process.stdout.write(JSON.stringify({ company, ticker, source, ...recordHolderCandidates(text) }, null, 2) + "\n");
}
