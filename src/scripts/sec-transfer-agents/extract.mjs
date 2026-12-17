// Extract named organizations only from explicit transfer-agent statements in Item 5.
const itemHeading = /^\s*item\s+(\d+[a-z]?)\s*[.:-]/i;
const orgName = "([A-Z][A-Za-z0-9&' -]{1,90}?(?:,\\s*)?(?:\\bTrust Company(?:,\\s*N\\.A\\.)?|\\bN\\.A\\.|\\bLLC\\b|\\bInc\\.|\\bCorporation\\b|\\bInvestor Services\\b))";
const assertions = [
  new RegExp("\\b(?:[Oo]ur|[Tt]he) transfer agent(?: and registrar)? is\\s+" + orgName, "g"),
  new RegExp("(?:^|[.!?]\\s+)" + orgName + "\\s+serves as (?:our|the) transfer agent\\b", "g"),
];

export function transferAgentCandidates(text) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const names = new Map();
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].match(itemHeading)?.[1] !== "5") continue;
    let end = i + 1;
    while (end < lines.length && !itemHeading.test(lines[end])) end++;
    const section = lines.slice(i + 1, end).join(" ").replace(/\s+/g, " ").trim();
    for (const pattern of assertions) {
      for (const match of section.matchAll(pattern)) {
        const name = match[1].trim();
        names.set(name.toLowerCase(), name);
      }
    }
  }
  const candidates = Array.from(names.values());
  return {
    status: candidates.length === 0 ? "not-found" : candidates.length === 1 ? "review" : "ambiguous",
    candidates,
  };
}
