import { encodeCascade } from "./cascade";
import type { Highlight } from "./records";

export function copyControl(clip: Highlight) {
  const url = location.origin + location.pathname + encodeCascade(clip);
  const row = document.createElement("div");
  row.className = "share";
  const button = document.createElement("button");
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14l4-4M7 11l-2 2a4.25 4.25 0 0 0 6 6l3-3M17 13l2-2a4.25 4.25 0 0 0-6-6l-3 3"/></svg><span>Copy replay link</span>';
  const status = document.createElement("small");
  status.role = "status";
  const field = document.createElement("input");
  field.readOnly = true;
  field.hidden = true;
  field.value = url;
  field.setAttribute("aria-label", "Replay link");
  field.onclick = () => field.select();
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = local
        ? "Copied · This preview link works on this device only."
        : "Link copied · Includes just this move.";
      field.hidden = true;
    } catch {
      status.textContent = local
        ? "Copy this link for this device only."
        : "Select and copy the link below.";
      field.hidden = false;
      field.focus();
      field.select();
    }
  };
  row.append(button, status, field);
  return row;
}
