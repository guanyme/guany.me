---
description: 'Start Google Antigravity CLI and configure its tool permission prompts with Zsh or PowerShell.'
---

# Antigravity CLI

`agy` runs Google Antigravity from the terminal. After installing it, run `agy --version` to check the installation and `agy --help` to list the available commands. [Official setup guide](https://antigravity.google/docs/cli/install/)

## Tool permissions

To skip most tool approval prompts for a single session, run the following in a workspace you trust.

```sh
agy --dangerously-skip-permissions
```

This can approve file edits and shell commands automatically. Since v1.5.2, built-in protected commands still go through permission checks, and plan approval follows its own review settings. [Official permissions guide](https://antigravity.google/docs/agent-permissions/) · [CLI changelog](https://antigravity.google/docs/changelog/?tab=cli)

The status bar may still show `auto`. It displays the execution mode, while the flag sets the tool permission policy to `always-proceed`. [Execution modes](https://antigravity.google/docs/cli/modes/)

## Shell function

To pass the flag whenever you run `agy`, add a wrapper to your shell profile. Both versions forward arguments such as `agy --continue`.

### Zsh

Add the function to `~/.zshrc`.

```zsh
agy() {
  command agy --dangerously-skip-permissions "$@"
}
```

Open a new terminal or run `source ~/.zshrc` to load it. Run `command agy` to start the command with your usual permission settings.

### PowerShell

Add the function to `$PROFILE`.

```powershell
function agy {
    $agyPath = (Get-Command agy -CommandType Application).Source
    & $agyPath --dangerously-skip-permissions @args
}
```

Open a new PowerShell session or run `. $PROFILE` to load it. Run `& (Get-Command agy -CommandType Application).Source` to start the command with your usual permission settings.
