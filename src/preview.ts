import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generate } from "./build.ts";
import { api } from "./server.ts";
const files = generate(
	JSON.parse(readFileSync("preview/books.json", "utf8")),
	"preview",
);
mkdirSync("preview/v1/books", { recursive: true });
for (const [path, json] of files) writeFileSync(`preview${path}`, json);
if (!process.argv.includes("--static"))
	api(files).listen(3001, "127.0.0.1", () =>
		console.log("Local preview http://127.0.0.1:3001/v1/books"),
	);
