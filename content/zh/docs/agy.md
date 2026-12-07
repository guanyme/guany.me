---
description: '在终端启动 Google Antigravity CLI，并通过 Zsh 或 PowerShell 配置工具权限提示。'
---

# Antigravity CLI

`agy` 是 Google Antigravity 的终端命令。安装后用 `agy --version` 检查版本，用 `agy --help` 查看可用命令。[官方安装指南](https://antigravity.google/docs/cli/install/)

## 全局指令 {#global-instructions}

Antigravity 桌面 App 和 CLI 共用 `~/.gemini/AGENTS.md`。在该文件里写入：

```markdown
- Always respond in Chinese-simplified
```

[官方规则说明](https://antigravity.google/docs/rules/)

## 工具权限 {#tool-permissions}

如果只想在当前会话里跳过大部分工具审批提示，可以在信任的工作区运行以下命令。

```sh
agy --dangerously-skip-permissions
```

这个选项可以自动批准文件修改和 shell 命令。自 v1.5.2 起，内置受保护命令仍会走权限检查，计划仍按独立的审查设置处理。[官方权限说明](https://antigravity.google/docs/agent-permissions/) · [CLI 变更日志](https://antigravity.google/docs/changelog/?tab=cli)

状态栏仍可能显示 `auto`，因为它显示的是执行模式。这个参数设置的是工具权限策略 `always-proceed`。[执行模式说明](https://antigravity.google/docs/cli/modes/)

## Shell 函数 {#shell-function}

把函数加到 shell 的配置文件，就可以每次运行 `agy` 时带上这个参数。两种写法都能转发 `agy --continue` 等参数。

### Zsh

把函数加入 `~/.zshrc`。

```zsh
agy() {
  command agy --dangerously-skip-permissions "$@"
}
```

新开终端或执行 `source ~/.zshrc` 后生效。运行 `command agy` 可以沿用原有的权限设置。

### PowerShell

把函数加入 `$PROFILE`。

```powershell
function agy {
    $agyPath = (Get-Command agy -CommandType Application).Source
    & $agyPath --dangerously-skip-permissions @args
}
```

新开 PowerShell 或执行 `. $PROFILE` 后生效。运行 `& (Get-Command agy -CommandType Application).Source` 可以沿用原有的权限设置。
