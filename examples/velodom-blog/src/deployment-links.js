/**
 * ----------------------------------------
 * Module: Static Hosting Links
 * ----------------------------------------
 * Keeps native link destinations usable when the teaching site lives under
 * a repository prefix. The router still receives logical application paths.
 * ----------------------------------------
 */

/** Prefix local navigation links, including links created by reactive bindings. */
export function installDeploymentLinks(baseUrl) {
  const base = String(baseUrl || "/").replace(/\/+$/, "");
  if (!base) return () => {};

  const selector = "a[vd-nav], a[data-vd-nav]";
  const update = link => {
    const href = link.getAttribute("href");
    if (!href?.startsWith("/") || href.startsWith("//")
      || href === base || href.startsWith(`${base}/`)
      || href.startsWith(`${base}#`) || href.startsWith(`${base}?`)) return;
    link.setAttribute("href", `${base}${href}`);
  };
  const scan = node => {
    if (!(node instanceof Element)) return;
    if (node.matches(selector)) update(node);
    node.querySelectorAll(selector).forEach(update);
  };
  document.querySelectorAll(selector).forEach(update);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") scan(record.target);
      else record.addedNodes.forEach(scan);
    }
  });
  observer.observe(document.documentElement, {
    subtree: true, childList: true, attributes: true, attributeFilter: ["href"]
  });
  return () => observer.disconnect();
}
