import { useEffect, useRef, useState } from "react";
import { themeTokens } from "@/lib/plugins/manifest";
import { cn } from "@/lib/utils";

const isDark = () => document.documentElement.classList.contains("dark");

/** The app's colour tokens and font as a <style>, so a page can follow the theme. */
function themeStyle(): string {
  const style = getComputedStyle(document.documentElement);
  const tokens = themeTokens
    .map((token) => `--${token}:${style.getPropertyValue(`--${token}`).trim()};`)
    .join("");
  const font = getComputedStyle(document.body).fontFamily.replace(/[<>]/g, "");
  return `<style>:root{${tokens}color-scheme:${isDark() ? "dark" : "light"}}html,body{background:var(--background);color:var(--foreground);font-family:${font}}</style>`;
}

/** Puts the theme's <style> first in the page's <head>, so the page's own CSS comes after it. */
export function withTheme(html: string, style: string): string {
  const head = html.match(/<head[^>]*>/i);
  if (head?.index !== undefined) {
    const at = head.index + head[0].length;
    return html.slice(0, at) + style + html.slice(at);
  }
  return style + html;
}

/**
 * A page written by a model, shown in a sandboxed frame of the plugin host
 * (public/plugin-host.html): scripts run, but with an opaque origin (no
 * `allow-same-origin`), so the page can't touch the app's storage, and the
 * host's policy lets it load nothing and reach no server. Unlike a plugin
 * panel it gets no bridge: it can't read or change the user's data. The
 * frame starts over when the theme changes, with the new colours.
 */
export function SandboxFrame({
  html,
  title,
  className,
}: {
  html: string;
  title: string;
  className?: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [dark, setDark] = useState(isDark);

  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = frame.current;
    if (!target) return;
    const page = withTheme(html, themeStyle());
    let loaded = false;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== target.contentWindow || loaded) return;
      if ((event.data as { type?: string })?.type !== "bv:host-ready") return;
      loaded = true;
      target.contentWindow?.postMessage({ type: "bv:load", html: page }, "*");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [html, dark]);

  return (
    <iframe
      key={`${dark ? "dark" : "light"}:${html.length}`}
      ref={frame}
      src="/plugin-host.html"
      title={title}
      // Scripts only: no same origin (storage, cookies), no popups, forms or top navigation.
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className={cn("block size-full border-0 bg-background", className)}
    />
  );
}
