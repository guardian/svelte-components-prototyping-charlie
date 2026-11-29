export const getLiveHarnessAndInjectAtom = async (
  atomConfig,
  atomAssets = {},
) => {
  if (!atomConfig.path || !atomConfig.liveHarnessConfig.parentArticleId) {
    return `<html><body><h2>Please set 'path' and 'parentArticleId' in project.config.js</h2></body></html>`
  }

  const html = atomAssets.atomHTML ?? ""
  const css = atomAssets.cssHref ? `@import url("${atomAssets.cssHref}");` : ""
  const js = atomAssets.jsSrc
    ? `var script = document.createElement("script"); script.type = "module"; script.src = "${atomAssets.jsSrc}"; document.body.appendChild(script);`
    : ""

  const interactiveAtom = {
    id: atomConfig.path,
    title: atomConfig.title,
    css,
    html,
    js,
    weighting: atomConfig.liveHarnessConfig.atomWeighting || "inline",
    position: atomConfig.liveHarnessConfig.atomPosition || 1,
    placement: atomConfig.liveHarnessConfig.placement || "body",
    customData:
      JSON.stringify(atomConfig.liveHarnessConfig.customData) || undefined,
  }

  if (!process.env.PANDA_TOKEN) {
    throw new Error("PANDA_TOKEN environment variable is not set")
  }

  const params =
    atomConfig.liveHarnessConfig.renderingPlatform === "apps" ? "?dcr=apps" : ""

  const harnessWithAtomsHTML = await fetch(
    `https://preview.gutools.co.uk/desktop-auth/render-harness/${atomConfig.liveHarnessConfig.parentArticleId}${params}`,
    {
      method: "POST",
      body: JSON.stringify([interactiveAtom]),
      headers: {
        "Content-Type": "application/json",
        Authorization: process.env.PANDA_TOKEN,
      },
    },
  )
  if (!harnessWithAtomsHTML.ok) {
    return `<html><body><h2>Error fetching live harness (${harnessWithAtomsHTML.status}: ${harnessWithAtomsHTML.statusText})</h2></body></html>`
  }
  return await harnessWithAtomsHTML.text()
}
