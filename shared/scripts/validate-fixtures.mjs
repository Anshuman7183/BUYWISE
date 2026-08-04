import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { RecommendationResponseSchema } from "../dist/index.js";

const fixtureDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures"
);
const fixtureNames = [
  "recommendation-success.json",
  "recommendation-partial.json"
];

for (const fixtureName of fixtureNames) {
  const fixturePath = path.join(fixtureDirectory, fixtureName);
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));
  const result = RecommendationResponseSchema.safeParse(fixture);

  if (!result.success) {
    console.error(`${fixtureName} is invalid`);
    console.error(result.error.issues);
    process.exitCode = 1;
    continue;
  }

  console.log(`${fixtureName}: valid`);
}
