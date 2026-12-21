import http from "node:http";
import { AddressInfo } from "node:net";
import { promises as fs } from "node:fs";
import { fetch } from "@/background/helpers/http.js";

vi.mock("@/background/helpers/electron.js", () => ({
  getAppVersion: () => "1.2.3",
}));

async function withServer(
  handler: http.RequestListener,
  fn: (baseURL: string) => Promise<void>,
): Promise<void> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("helpsers/http", () => {
  it("fetch/utf8", async () => {
    const data = await fs.readFile("./src/tests/testdata/http/utf8.txt");
    let userAgent: string | undefined;
    await withServer(
      (req, res) => {
        if (req.url === "/foo/bar.baz") {
          userAgent = req.headers["user-agent"];
          res.writeHead(200, { "Content-Type": "text/plain" });
          res.end(data);
        }
      },
      async (baseURL) => {
        const result = await fetch(`${baseURL}/foo/bar.baz`);
        expect(result).toBe("ハロー、ワールド!");
        expect(userAgent).toBe("ShogiHome/1.2.3");
      },
    );
  });

  it("fetch/sjis", async () => {
    const data = await fs.readFile("./src/tests/testdata/http/sjis.txt");
    await withServer(
      (req, res) => {
        if (req.url === "/foo/bar.baz") {
          res.writeHead(200, { "Content-Type": "text/plain; charset=Shift_JIS" });
          res.end(data);
        }
      },
      async (baseURL) => {
        const result = await fetch(`${baseURL}/foo/bar.baz`);
        expect(result).toBe("ハロー、Shift_JIS!");
      },
    );
  });
});
