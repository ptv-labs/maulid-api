import { readFileSync } from "node:fs";
import { generate } from "./build.ts";
const files = generate(JSON.parse(readFileSync("data/books.json", "utf8")));
const reports = [...files]
	.filter(([path]) => path.endsWith("/quality.json"))
	.map(([, json]) => JSON.parse(json));
console.log(JSON.stringify(reports, null, 2));
