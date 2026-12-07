---
description: 'Start Google Antigravity CLI and configure its tool permission prompts with a Zsh function.'
---

# Antigravity CLI

`agy` runs Google Antigravity from the terminal. After installing it, run `agy --version` to check the installation and `agy --help` to list the available commands. [Official setup guide](https://antigravity.google/docs/cli/install/)

## Global rules

The Antigravity desktop app and CLI both load `~/.gemini/AGENTS.md` across local projects. To get replies in Simplified Chinese, add this line to the file. [Official rules guide](https://antigravity.google/docs/rules/)

```md
- Always respond in Simplified Chinese.
```

## Tool permissions

To skip most tool approval prompts for a single session, run the following in a workspace you trust.

```sh
agy --dangerously-skip-permissions
```

This can approve file edits and shell commands automatically. Since v1.5.2, built-in protected commands still go through permission checks, and plan approval follows its own review settings. [Official permissions guide](https://antigravity.google/docs/agent-permissions/) · [CLI changelog](https://antigravity.google/docs/changelog/?tab=cli)

The status bar may still show `auto`. It displays the execution mode, while the flag sets the tool permission policy to `always-proceed`. [Execution modes](https://antigravity.google/docs/cli/modes/)

## Zsh function

To pass the flag whenever you run `agy` from Zsh, add this function to `~/.zshrc`.

```zsh
agy() {
  command agy --dangerously-skip-permissions "$@"
}
```

Open a new terminal or run `source ~/.zshrc` to load it. The function forwards arguments such as `agy --continue`. Run `command agy` to bypass the function and use your usual permission settings.
