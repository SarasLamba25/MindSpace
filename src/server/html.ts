export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// JSON that is safe to place inside an inline <script>.
export function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(new RegExp(String.fromCharCode(0x2028), "g"), "\\u2028")
    .replace(new RegExp(String.fromCharCode(0x2029), "g"), "\\u2029");
}

interface PopupOptions {
  icon: string;
  title: string;
  titleColor: string;
  bodyHtml: string; // must already be escaped / trusted
  script?: string; // trusted inline script
  closeLabel?: string;
}

export function popupPage({ icon, title, titleColor, bodyHtml, script, closeLabel }: PopupOptions): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>MindSpace</title></head>
  <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background-color: #f1f5f9; color: #1e293b;">
    <div style="max-width: 460px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">
      <div style="font-size: 36px; margin-bottom: 12px;">${icon}</div>
      <h3 style="color: ${titleColor}; margin: 0 0 8px 0; font-size: 18px;">${escapeHtml(title)}</h3>
      <div style="font-size: 13px; color: #64748b; line-height: 1.6;">${bodyHtml}</div>
      ${closeLabel ? `<button onclick="window.close()" style="margin-top: 16px; padding: 8px 16px; background-color: #475569; color: white; border: none; border-radius: 8px; cursor: pointer;">${escapeHtml(closeLabel)}</button>` : ""}
    </div>
    ${script ? `<script>${script}</script>` : ""}
  </body>
</html>`;
}
