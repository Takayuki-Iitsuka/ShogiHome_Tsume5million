import { Plugin } from "vite";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function htmlTemplate(map: Record<string, string>): Plugin {
  return {
    name: "html-template",
    transformIndexHtml: {
      order: "pre",
      handler(html: string): string {
        let result = html;
        for (const [key, value] of Object.entries(map)) {
          const regex = new RegExp(`<% *${escapeRegExp(key)} *%>`, "g");
          result = result.replace(regex, () => value);
        }
        return result;
      },
    },
  };
}
