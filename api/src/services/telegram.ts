import axios from "axios";
import { CONFIG } from "../config.js";
import { log } from "../log.js";

export async function notifyTelegram(text: string): Promise<boolean> {
  if (!CONFIG.telegramBotToken || !CONFIG.telegramChatId) return false;
  try {
    const url = `https://api.telegram.org/bot${CONFIG.telegramBotToken}/sendMessage`;
    const res = await axios.post(url, {
      chat_id: CONFIG.telegramChatId,
      text,
      parse_mode: "Markdown",
      disable_web_page_preview: true,
    }, { timeout: 8000 });
    return Boolean(res.data?.ok);
  } catch (e: any) {
    log.warn("[telegram] send failed: " + (e?.message ?? String(e)));
    return false;
  }
}
