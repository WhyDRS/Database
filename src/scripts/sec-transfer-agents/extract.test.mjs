import assert from "node:assert/strict";
import { test } from "node:test";
import { transferAgentCandidates } from "./extract.mjs";

const cases = [
  ["Our transfer agent is Example Trust Company, N.A. Its address is 123 Example Street.", ["Example Trust Company, N.A."]],
  ["Example Investor Services serves as our transfer agent and registrar.", ["Example Investor Services"]],
  ["Our former transfer agent is Example Registry LLC.", []],
  ["Our transfer agent is Example Registry LLC. Our transfer agent is Other Registry Inc.", ["Example Registry LLC", "Other Registry Inc."]],
  ["Our transfer agent is Example Registry LLC.\nItem 6. Other\nOur transfer agent is External Registry LLC.", ["Example Registry LLC"]]
];
for (const [index, [text, candidates]] of cases.entries()) {
  test("transfer agent case " + (index + 1), () => {
    const result = transferAgentCandidates("Item 5. Market\n" + text);
    assert.deepEqual(result, { candidates, status: candidates.length === 0 ? "not-found" : candidates.length === 1 ? "review" : "ambiguous" });
  });
}
