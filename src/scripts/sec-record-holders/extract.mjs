// Read-only extraction of candidate record-holder counts from plain-text 10-Ks.
export function recordHolderCandidates(text) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const item = /^\s*item\s+(\d+[a-z]?)\s*[.:-]/i;
  const sections = [];
  for (let index = 0; index < lines.length; index++) {
    if (lines[index].match(item)?.[1] !== "5") continue;
    let end = index + 1;
    while (end < lines.length && !item.test(lines[end])) end++;
    sections.push(lines.slice(index + 1, end).join(" ").replace(/\s+/g, " "));
  }

  const label = "(?:shareholders|stockholders|holders) of record|record (?:shareholders|stockholders|holders)";
  const number = "([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?![0-9,.])";
  const patterns = [
    new RegExp("\\b(?:approximately |about )?" + number + "\\s+(?:" + label + ")\\b", "gi"),
    new RegExp("\\b(?:" + label + ")\\s*(?::|was|were|totaled)\\s*(?:approximately |about )?" + number, "gi"),
  ];
  const candidates = [];
  for (const section of sections) {
    for (const pattern of patterns) {
      for (const match of section.matchAll(pattern)) {
        // Don't treat a count fragment or part of a decimal as a new number.
        if (/[0-9,.]/.test(section[match.index - 1] ?? "")) continue;
        const count = Number(match[1].replaceAll(",", ""));
        if (!Number.isSafeInteger(count)) continue;
        const context = section.slice(Math.max(0, match.index - 100), match.index + match[0].length + 100).trim();
        candidates.push({ count, context });
      }
    }
  }
  return { status: candidates.length === 0 ? "not-found" : candidates.length === 1 ? "review" : "ambiguous", candidates };
}
