import { router } from "./query.ts";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { generate } from "./build.ts";
import { composeReading } from "../sdk/src/reading.ts";
export function api(files: Map<string, string>) {
	const lookup = router(files);
	return createServer(async (req, res) => {
		res.setHeader("Access-Control-Allow-Origin", "*");
		res.setHeader("Content-Type", "application/json; charset=utf-8");
		const url = req.url ?? "";
		const custom = /^\/v1\/books\/([a-z0-9-]+)\/readings\/custom$/.exec(url);
		if (custom && req.method === "OPTIONS") {
			res
				.writeHead(204, {
					"Access-Control-Allow-Methods": "POST",
					"Access-Control-Allow-Headers": "Content-Type",
				})
				.end();
			return;
		}
		if (custom && req.method === "POST") {
			res.setHeader("Cache-Control", "no-store");
			const body = files.get(`/v1/books/${custom[1]}.json`);
			if (!body) {
				res.writeHead(404).end('{"error":"Not found"}');
				return;
			}
			if (
				req.headers["content-type"]?.split(";")[0].trim() !== "application/json"
			) {
				res.writeHead(415).end('{"error":"Expected application/json"}');
				return;
			}
			try {
				const chunks: Buffer[] = [];
				let size = 0;
				for await (const chunk of req) {
					size += chunk.length;
					if (size > 65536) {
						res.writeHead(413).end('{"error":"Maximum 64 KiB"}');
						return;
					}
					chunks.push(chunk);
				}
				const { tawassul, mode = "full" } = JSON.parse(
					Buffer.concat(chunks).toString(),
				);
				if (!Array.isArray(tawassul)) throw new Error();
				const sections = composeReading(JSON.parse(body), mode, tawassul);
				res.end(
					JSON.stringify({ bookId: custom[1], mode, custom: true, sections }),
				);
			} catch {
				res.writeHead(400).end('{"error":"Invalid tawassul or mode"}');
			}
			return;
		}
		if (custom || (req.method !== "GET" && req.method !== "HEAD")) {
			res
				.writeHead(405, { Allow: custom ? "POST, OPTIONS" : "GET, HEAD" })
				.end('{"error":"Method not allowed"}');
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
