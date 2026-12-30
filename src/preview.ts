import { readFileSync } from "node:fs";
import { generate, writeFiles } from "./build.ts";
import { api } from "./server.ts";
const files = generate(
	JSON.parse(readFileSync("preview/books.json", "utf8")),
	"preview",
);
writeFiles("preview", files);
if (!process.argv.includes("--static"))
	api(files).listen(3001, "127.0.0.1", () =>
		console.log("Local preview http://127.0.0.1:3001/v1/books"),
	);
