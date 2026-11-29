import { execSync } from "child_process"

export function getRepoUrl() {
  try {
    return execSync("git remote get-url origin", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .trim()
      .replace(/\.git$/, "") // remove .git suffix
      .replace(/^git@github\.com:/, "https://github.com/") // convert SSH URL to HTTPS URL
  } catch {
    return null
  }
}
