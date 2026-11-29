import config from "../project.config.js"
import AWS from "aws-sdk"
import { listDirectories, listFiles } from "./utils/fileSystem.js"
import path from "path"
import ora from "ora"
import fs from "fs"
import { lookup } from "mime-types"
import { buildAtoms } from "./build.js"
import { exit } from "process"

if (!config.path) {
  console.error("\x1b[31m🚨 No S3 path configured. Please set a unique deploy path in project.config.js\x1b[0m 🚨")
  exit()
}

const buildPath = path.resolve("build")
const atomsPath = path.resolve("src/atoms")

const spinner = ora()

const s3 = new AWS.S3()
const bucketName = "gdn-cdn"
const cdnUrl = "https://interactive.guim.co.uk"

// Iframe bundles reference their assets relatively. The `assets/` folder inside
// the build output is uploaded to a sibling `assets/` folder next to index.html,
// so every link simply points to "assets/...".
const assetsPath = "assets"

iframe().catch((error) => {
  if (error.name === "InvalidToken") {
    spinner.fail(
      "Your AWS credentials are invalid. Please get a new set of credentials from Janus: https://janus.gutools.co.uk/",
    )
  } else if (error.name === "ExpiredToken") {
    spinner.fail(
      "Your AWS credentials have expired. Please get a new set of credentials from Janus: https://janus.gutools.co.uk/",
    )
  } else {
    spinner.fail()
    console.error(error)
  }
})

async function iframe() {
  await buildAtoms(assetsPath)

  // print empty line
  console.log("")

  const atoms = await listDirectories(atomsPath)

  for (let atom of atoms) {
    if (config.excludeFromBuild && config.excludeFromBuild.includes(atom)) {
      spinner.start(`Skipping atom '${atom}'`)
      spinner.succeed()
      continue
    }

    await deployIframe(atom)
  }
}

async function deployIframe(atomName) {
  spinner.start(`Deploying iframe '${atomName}'`)

  const atomBuildPath = path.join(buildPath, atomName)
  const prefix = `embed/iframes/${config.path}/${atomName}`

  // Wrap the prerendered atom markup in a standalone, auto-resizing iframe page.
  const mainHtml = fs.readFileSync(path.join(atomBuildPath, "main.html"), "utf-8")
  const indexHtml = buildIframeIndexHtml(mainHtml)

  await upload(indexHtml, `${prefix}/index.html`)

  // Bundle files sit alongside index.html, matching the relative paths it references.
  const bundleFiles = ["app.js", "app.js.map", "style.css"]
  for (let fileName of bundleFiles) {
    const filePath = path.join(atomBuildPath, fileName)
    if (!fs.existsSync(filePath)) continue
    await upload(fs.createReadStream(filePath), `${prefix}/${fileName}`)
  }

  await deployAssets(atomName, prefix)

  const iframeURL = `${cdnUrl}/${prefix}/index.html`
  spinner.succeed(`Iframe '${atomName}' deployed to: ${iframeURL}`)
}

async function deployAssets(atomName, prefix) {
  // Assets may live in the shared build/assets folder (copied from src/assets)
  // and/or in a per-atom build/<atom>/assets folder. Upload both to <prefix>/assets.
  const assetDirs = [
    path.join(buildPath, "assets"),
    path.join(buildPath, atomName, "assets"),
  ]

  for (let assetsDir of assetDirs) {
    if (!fs.existsSync(assetsDir)) continue

    const paths = await listFiles(assetsDir, {
      filter: [".DS_Store", ".gitkeep"],
    })

    for (let filePath of paths) {
      const relativePath = path.relative(assetsDir, filePath)
      const key = `${prefix}/assets/${relativePath}`
      await upload(fs.createReadStream(filePath), key)
    }
  }
}

async function upload(body, key, params = {}) {
  let defaultParams = {
    Bucket: bucketName,
    ACL: "public-read",
    CacheControl: "max-age=30",
  }

  const explicitContentType = lookup(key)
  if (explicitContentType) {
    defaultParams.ContentType = explicitContentType
  }

  let uploadParams = {
    ...defaultParams,
    ...params,
    Key: key,
    Body: body,
  }

  return s3.upload(uploadParams).promise()
}

function buildIframeIndexHtml(mainHtml) {
  return `<!DOCTYPE html>
<html>
<head>
	<meta charset="UTF-8">
	<title></title>
	<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
	<script>
	(function () {
		var mq = window.matchMedia("(prefers-color-scheme: dark)");
		function apply() {
			if (!document.body) return;
			const isDarkMode = mq.matches;
			document.body.setAttribute("data-color-scheme", isDarkMode ? "dark" : "light");
		}
		function start() {
			if (document.readyState === "loading") {
				document.addEventListener("DOMContentLoaded", apply, { once: true });
			} else {
				apply();
			}
		}
		start();
		if (mq.addEventListener) mq.addEventListener("change", apply);
		else mq.addListener(apply);
	})();
	</script>
	<link rel="stylesheet" type="text/css" href="style.css">
	<link rel="stylesheet" type="text/css" href="https://interactive.guim.co.uk/embed/aus/assets/font-faces.css">
	<script src="https://interactive.guim.co.uk/libs/iframe-messenger/iframeMessenger.js"></script>

</head>
<body>

	<style>

		body {
			background-color: var(--primary-bg-color) !important;
		}

		.interactive-wrapper {
			width : 100%;
		}

	</style>

	<div class="interactive-wrapper">
		${mainHtml}
	</div>


<script src="app.js"></script>
<script>
    iframeMessenger.enableAutoResize();
</script>

</body>
</html>`
}
