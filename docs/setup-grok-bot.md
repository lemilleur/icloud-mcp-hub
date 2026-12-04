# Agent-host setup

[English](setup-grok-bot.md) · [Русский](setup-grok-bot.ru.md)

This replaces the upstream guide with deployment-independent instructions for this fork.

- If the agent host can launch a local Node process, follow [local stdio setup](setup-local.md).
- If it supports remote Streamable HTTP and an Authorization header, follow [hosted setup](setup-hosted.md).
- If it only supports OAuth-based remote connectors, an additional OAuth integration is required; this project does not implement one yet.

Configure credentials in the host's protected settings, not in a conversation. Do not ask an agent to paste an Apple password into chat or commit it. A hosted agent receives only its personal MCP token. Product-specific configuration details depend on the host's current capabilities.
