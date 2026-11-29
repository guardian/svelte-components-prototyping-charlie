[![stability-beta](https://img.shields.io/badge/stability-beta-33bbff.svg)](https://github.com/mkenney/software-guides/blob/master/STABILITY-BADGES.md#beta)

## What is this?

This is an opinionated template for creating interactive atoms. It uses [Vite](https://vitejs.dev/) in combination with [Rollup](https://rollupjs.org/guide/en/) for a smooth development experience and fast builds.

- 💡 Instant local dev server start (no bundling required)
- ⚡️ Instant visual feedback through [Hot Module Replacement (HMR)](https://vitejs.dev/guide/features.html#hot-module-replacement)
- 🔧 Built-in support for [Preact](https://preactjs.com/) or [Svelte](https://svelte.dev/) (Svelte 5 or older, [see below](#using-svelte-5-or-older-versions))
- 📝 Prerendering enabled by default
- 📦 Effortless deployment

## How to use the template

### Prerequisites

The template is compatible with Node 22+. You can install new versions of node using [NVM](https://github.com/nvm-sh/nvm#installing-and-updating).

### Getting started

1. Click the "Use this template" button on this page to create a new repository.
2. Clone the repo
3. Install dependencies: `npm install`

To start the dev server:

```
npm run dev
```

To build for production:

```
npm run build
```

Builds will be placed in the `/build` directory.

### Deployment

Fill out `project.config.js`:

```js
{
    "title": "Title of your interactive",
    "path": "year/month/unique-title"
}
```

To deploy to the Interactives S3 bucket you need AWS credentials for the Interactives account in your command line. You can get these from the Guardian's permissions manager system [Janus](https://janus.gutools.co.uk/). You need to be assigned these permissions and be on a Guardian network or VPN to see them on Janus.

By default you'll want to run this command:

```
npm run deploy:live
```

But **if you're making changes to an atom that has already been published**, it is advisable to use:

```
npm run deploy:preview
```

This will make the changes visible in composer preview, but not on the live page, allowing the atom to be tested before being published to the live page.

Running the deploy task will output the url to be embedded in Composer.

The deployed `config.json` also includes a `repoUrl` field (e.g. `https://github.com/guardian/interactive-midterms-2026`), derived from the git `origin` remote, so atoms can be traced back to their source repo.

To verify that deploy was picked up sucessfully:

```
npm run deploylog:live
```

Or:

```
npm run deploylog:preview
```

## Project structure

The files that make up your interactive atom live in the `/src` directory. This is what a typical src directory looks like:

- `/assets`
- `/atoms`
- `/lib`

### Assets

The recommended place for putting any static assets (Images, JSON, etc.). These assets are shared between atoms and can be referenced using `__assetsPath__`. For example:

```html
<img src="__assetsPath__/guardian-logo.svg" alt="Guardian logo" />
```

The **assetsPath** string is automatically replaced with the correct path when running the dev server or building for production.

### Atoms

Each directory in the `/atoms` folder represents a single interactive atom. To create a new atom, duplicate an existing atom and give it a descriptive name.

When embedding multiple atoms on the same Composer page, make sure you use unique CSS IDs for each atom in their respective `main.html` files.

```html
<div id="some-unique-id">{{ html }}</div>
```

You will need to change this ID in `app.js` too.

```js
const app = new Atom({
  target: document.getElementById("some-unique-id"),
  hydrate: true,
  props: {},
})
```

### Lib

Source files that are shared by multiple atoms should be placed in the `/lib` folder. These files should be referenced using the `$lib` import alias. For example:

```js
import SharedComponent from "$lib/components/SharedComponent.svelte"
```

## Remote preview
Preview your atom in a browser or mobile app directly using the remote-preview tool (you will need [Janus](https://janus.gutools.co.uk/credentials?permissionId=interactives-dev) credentials):

```
npm run remote-preview
```

This will run in the repository root by default, which is usually what you want.

To run it on atom code in a different directory:

```
npx remote-preview --projectPath <absolute-path-to-project> --project <optional-project-name>
```

## Preact support

[Preact](https://preactjs.com/) support is enabled by default. It relies on the Preact plugin for Vite (`@preact/preset-vite`) in `vite.config.js`

The `app.js` remains the entry point for the atom. Here's an example of what it would look like when using Preact:

```js
import "./styles/main.scss"
import { render } from "preact"
import Atom from "./components/Atom"

render(<Atom />, document.getElementById("gv-atom"))
```

And here's an example of what `app.prerender.js` should look like:

```js
import renderToString from "preact-render-to-string"
import mainHTML from "./main.html?raw"
import Atom from "./components/Atom"

export function render() {
  const html = renderToString(<Atom />)
  return mainHTML.replace("{{ html }}", html)
}
```

## Other features

### Article layouts

Atoms added into **interactive** articles can change the layout of the article page: the headline,
byline, body content, etc.

In the default [`main.scss`], we re-arrange the default _interactive_ layout slightly, so it looks
more like a _regular_ article page ([see this PR for details](https://github.com/guardian/interactive-atom-template-2023/pull/68)), with this piece of code:

```scss
@use "$lib/article-layout/regular" with (
  $tophat: "none"
);
```

This file refers to the `regular.scss` file in [`lib/article-layout`](https://github.com/guardian/interactive-atom-template-2023/tree/main/src/lib/article-layout).

The other files in this folder provide different layout options. Simply swap out `regular` with eg. `inline-byline` to use that layout instead.

> [!NOTE]
> If your article page contains multiple custom atoms, only one of your atoms need to include
> this `@use "$lib/article-layout/*"`.
>
> These layout styles re-arrange the entire page structure: only one of your atoms needs to
> do this job.

### Top hats

Atoms can be displayed above the article furniture, as a "top hat".

First, change the `$tophat` variable in your `$lib/styles/article-layout` import (you can find this commented out in [main.scss](./src/atoms/default/styles/main.scss)).

Choose either `"inline"`, `"showcase"`, `"immersive"`, `"fullWidth` to control the weighting of the top hat.

```scss
@use "$lib/styles/article-layout.scss" with ($tophat: "inline");
```

Then, once you deploy your atom, simply add your atom embed URL into the _Main media_ input in
composer, rather than pasting it into the main copy area.

Find this input in the _Furniture_ menu.

You can test your atoms in the top-hat slot by choosing the "main media" template in the local development server.

> [!TIP]
> Using this method to achieve a top hat layout is better than JS-based approaches as it avoids [cumulative layout shift (CLS)](https://web.dev/articles/cls) from JavaScript that re-arranges the DOM after intial load.

### Brand colours, typography, breakpoints

This repo imports CSS and SCSS files from [interactive-style-library](https://github.com/guardian/interactive-style-library/blob/main/dist/source/breakpoints.scss), which provide colours, typography, and responsiveness utilities from [Source](https://zeroheight.com/2a1e5182b/p/300696-) and [Visuals' style guide](https://www.figma.com/design/lQ8KHxsb8xIJaMujuJV9dr/Colour-guide-2025?node-id=0-1&p=f).

These styles are provided as CSS variables, classes, and SCSS mixins; used like so.

```svelte
<h2 class="src-headline-medium-34">Breaking news</h2>

<p>The quick <span style="color: var(--vis-news-brown)">brown</span> fox</p>
<p>jumps over the lazy dog.</p>

<style lang="scss">
  p {
    @include src-article-17; /* Style all <p> tags as .src-article-17 */
    background-color: var(--src-brand-100);
  }
</style>
```

> [!TIP]
> Read [interactive-style-library's docs](https://github.com/guardian/interactive-style-library?tab=readme-ov-file#whats-in-the-box) for a complete list of available styles.
>
> These styles should be shown to you by VS Code's auto-completion menu automatically. If not, make
> sure to install the [recommended
> extensions](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace#_recommended-extensions).

Source styles are prefixed with `src` (eg. `.src-article-15`, `--src-culture-200`), Visual styles are
prefixed with `vis` (eg. `--vis-uk-party-con`).

Visuals colours and chart styles will respond to the browser's light or dark mode setting, eg.
`--vis-news-red` will switch between a lighter/darker automatically version.

> [!NOTE]
> To keep bundle sizes small, unused classes and variables are
> **purged** at build time by scanning your code to check which have been used. If you're running into problems related to missing colours, typography, etc., [read this
> guide](https://github.com/guardian/interactive-style-library/blob/main/docs/USAGE.md#purging-unused-styles).

### Using Svelte 5 or older versions

The default atom component ([Atom.svelte](src/atoms/default/components/Atom.svelte)) is a Svelte 5 component.

If you would prefer to use an older version of Svelte, you can! Svelte 5 was created to be a
backwards-compatible upgrade, so you can use older Svelte syntax (`export let prop`, `$: { //...
}`, etc) in `Atom.svelte` and other components without needing to change any settings.

However, you can't use syntax from _both_ Svelte 5 and Svelte 4 or older in the same component. Eg. you can't have `let { name = "atom" } = $props()` and `$: foo = index + 1`.

Read [this Svelte 5 documentation](https://svelte.dev/docs/svelte/v5-migration-guide) for more info.

### Dark mode

Ideally interactives should support dark mode. This project introduces some commonly-used variables that will switch value if the project is in dark mode. The color variables can be found in the `_colors.scss` file. The switch turning dark mode on or off is found in the [main.scss](https://github.com/guardian/interactive-atom-template-2023/blob/main/src/atoms/default/styles/main.scss) of the default atom.

The `main.scss` file above provides a simple background colour and text styles that should switch when in an app that is in dark mode. To disable this, just remove that code or make it more specific.

NB: the Guardian only supports dark mode on app, not web (as of July 2024).

To use these variables in css:

```
p {
     color: var(--primary-text-color);
}
```

NB: if you are using the [component library](https://github.com/guardian/interactive-component-library) in your project - it is advised to delete or disable the default \_colors.scss file in this repo. That's because the component also defines these variables and some switching code to detect if it is being run in dark mode. If you include both variable definitions, overrides could cause confusion about which definition wins out.

### Linting and formatting

ESLint and Prettier configurations are included in the project. To enforce those rules:

1. Open `.githooks/pre-commit` in a text editor
2. Uncomment this line: `# npx lint-staged`
3. Save the file

From that point on, ESLint and Prettier checks will run before every commit.

## Troubleshooting

### Using React modules with Preact breaks prerendering

If you want to use React modules with Preact, you need to set `ssr.noExternal` to `true` in `vite.config.js`. This ensures that import statements in dependencies are properly aliased to `preact/compat`.

See [Vite documentation](https://vitejs.dev/guide/ssr.html#ssr-externals) for more details.

## Supported browsers

A list of browsers that the guardian supports can be found here: [https://www.theguardian.com/help/recommended-browsers](https://www.theguardian.com/help/recommended-browsers)
