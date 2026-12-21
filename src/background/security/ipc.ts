import { WebFrameMain } from "electron";
import { getAppLogger } from "@/background/log.js";
import { isDevelopment } from "@/background/proc/env.js";
import { t } from "@/common/i18n/index.js";

const allowedIPCSenders = [{ protocol: "app:", host: /^bundle$/ }];

export function validateIPCSender(frame: WebFrameMain | null) {
  if (isDevelopment()) {
    return;
  }
  if (!frame) {
    const e = new Error(t.unexpectedEventSenderPleaseReport("null"));
    getAppLogger().error("validateIPCSender: frame is null");
    throw e;
  }
  const u = new URL(frame.url);
  for (const allowed of allowedIPCSenders) {
    if (u.protocol === allowed.protocol && allowed.host.test(u.host)) {
      return;
    }
  }
  const e = new Error(t.unexpectedEventSenderPleaseReport(frame.url));
  getAppLogger().error(e);
  throw e;
}
