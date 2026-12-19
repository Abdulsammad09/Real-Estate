import { headers } from "next/headers";
import { classifyHost, requestHost, requestOrigin } from "@/lib/seo/host";

export async function GET() {
  const headerList = await headers();
  const host = requestHost(headerList);

  if (classifyHost(host) !== "tenant") {
    return new Response("Website not found", { status: 404 });
  }

  const origin = requestOrigin(headerList, host);
  const script = `(function(){
  var current = document.currentScript;
  var origin = ${JSON.stringify(origin)};
  if (current && current.src) {
    try { origin = new URL(current.src).origin; } catch (e) {}
  }
  var frame = document.createElement("iframe");
  frame.src = origin + "/embed/calculator";
  frame.title = "Property calculator";
  frame.loading = "lazy";
  frame.style.width = "100%";
  frame.style.maxWidth = "420px";
  frame.style.height = "760px";
  frame.style.border = "0";
  frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  var mount = document.getElementById("agency-calculator") || (current && current.parentNode) || document.body;
  mount.appendChild(frame);
})();`;

  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript; charset=UTF-8",
      "Cache-Control": "no-store",
    },
  });
}
