export default {
  title: "Svelte atom template",
  path: null, // Use a UNIQUE path in the form YYYY/MM/slug-of-your-choosing, ie 2025/01/my-new-project
  liveHarnessConfig: {
    parentArticleId: null, // Available in Composer at Advanced -> Interactive development
    atomWeighting: "inline", // Options: 'inline' | 'supporting' | 'showcase' | 'thumbnail' | 'immersive' | 'fullWidth',
    renderingPlatform: "web", // Options: 'web' | 'apps',
    atomPosition: 1, // Sets the nth position the atom will appear in the article body
    placement: "body", // Options: 'body' | 'mainMedia',
    customData: { "foo": "bar", "state": "tas" , center: [147.871304879033, -42.48158585768145], zoom: 10  }, // Optional configuration data to be passed to the atom
  },
  placeholders: {
    headline: "How the Svelte atom template works",
    standfirst: "This is a description of how the Svelte atom template works",
    paragraphBefore: "Edit project.config.js to change the placeholder text.",
  },
  // Array of atoms to be excluded from build and deploy
  // excludeFromBuild: ["default"]
}
