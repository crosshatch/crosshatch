import PackageJson from "crosshatch/package.json" with { type: "json" }
import { Changelog, defineConfig, McpSource } from "vocs/config"

export default defineConfig({
  accentColor: "light-dark(#6D5BD0, #A99BFF)",
  banner: {
    content: "Crosshatch is in preview. Join the discord for updates.",
    dismissable: false,
    href: "https://discord.gg/CSXCRUKjh9",
    variant: "tip",
  },
  changelog: Changelog.github({
    prereleases: true,
    repo: "crosshatch/crosshatch",
  }),
  checkDeadlinks: true,
  codeHighlight: {
    themes: {
      dark: "tokyo-night",
      light: "github-light",
    },
  },
  description: PackageJson.description,
  editLink: {
    link: "https://github.com/crosshatch/crosshatch/edit/main/docs/src/pages/:path",
    text: "Edit on GitHub",
  },
  iconUrl: "/icon.svg",
  mcp: {
    enabled: true,
    sources: [McpSource.github({ repo: "crosshatch/crosshatch" })],
  },
  ogImageUrl: "https://crosshatch.dev/og.png",
  renderStrategy: "full-static",
  sidebar: {
    "/": [
      {
        items: [
          {
            items: [
              { link: "/quickstart/for-clients", text: "For Clients" },
              { link: "/quickstart/for-merchants", text: "For Merchants" },
            ],
            link: "/quickstart",
            text: "Quickstart",
          },
          { link: "/lifecycle", text: "Lifecycle" },
          { link: "/facilitation", text: "Facilitation" },
        ],
        text: "Introduction",
      },
      {
        items: [
          { link: "/asset", text: "Asset" },
          { link: "/mnemonic", text: "Mnemonic" },
          { link: "/required", text: "Required" },
          { link: "/payload", text: "Payload" },
          { link: "/extension", text: "Extension" },
        ],
        text: "Core Types",
      },
      {
        items: [
          { link: "/payer", text: "Payer" },
          { link: "/bridge", text: "Bridge" },
          { link: "/chx-rpc", text: "ChxRpc" },
          { link: "/scheme", text: "Scheme" },
        ],
        text: "Payment Capability",
      },
      {
        items: [
          { link: "/eip155", text: "EIP-155" },
          { link: "/solana", text: "Solana" },
        ],
        text: "Schemes",
      },
    ],
    "/articles": [{ link: "/articles", text: "All Articles" }],
  },
  socials: [
    { icon: "github", link: "https://github.com/crosshatch/crosshatch" },
    { icon: "discord", link: "https://discord.gg/CSXCRUKjh9" },
    { icon: "x", link: "https://x.com/CrosshatchDev" },
  ],
  title: "Crosshatch",
  titleTemplate: "%s ⋅ Crosshatch",
  topNav: [
    {
      link: "/",
      text: "Documentation",
    },
    {
      items: [
        {
          link: "/changelog",
          text: "Changelog",
        },
      ],
      text: `v${PackageJson.version}`,
    },
  ],
  twoslash: { explicitTrigger: false },
})
