import { router } from "./query.ts";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { generate } from "./build.ts";
export function api(files: Map<string, string>) {
	const lookup = router(files);
	return createServer((req, res) => {
		res.setHeader("Access-Control-Allow-Origin", "*");
		res.setHeader("Content-Type", "application/json; charset=utf-8");
		const url = req.url ?? "";
		if (req.method !== "GET" && req.method !== "HEAD") {
			res
				.writeHead(405, { Allow: "GET, HEAD" })
				.end('{"error":"Method not allowed"}');
			return;
		}
		if (/^\/playground\/?$/.test(url.split("?")[0])) {
			res.setHeader("Content-Type", "text/html; charset=utf-8");
			res.end(
				readFileSync(new URL("../playground/index.html", import.meta.url)),
			);
			return;
		}
		const [status, body] = lookup(url);
		res.writeHead(status).end(body);
	});
}
if (import.meta.main)
	api(generate(JSON.parse(readFileSync("data/books.json", "utf8")))).listen(
		3000,
		"127.0.0.1",
	);
