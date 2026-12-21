# Browser Bridge

Control your existing, signed-in **Microsoft Edge** tabs from **DeepSeek Harness Desktop** and **Antigravity App**.

DSH registers native browser tools; Antigravity App connects through MCP. Both use the same local bridge and Edge extension for page reading, screenshots, browser actions, and tab management.

[中文](README.md) · **English** · [Download v2.1.0](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.1.0) · [Documentation](docs/README.md) · [Changelog](CHANGELOG.md)

## Download and install

| Host | Package | Installation |
| --- | --- | --- |
| DSH Desktop | [dsh-browser-bridge-2.1.0.tgz](https://github.com/AshenJyy/browser-bridge/releases/download/v2.1.0/dsh-browser-bridge-2.1.0.tgz) | Add the local package in DSH plugin management, then restart the relevant profile or service |
| Antigravity App | [browser-bridge-antigravity-2.1.0.zip](https://github.com/AshenJyy/browser-bridge/releases/download/v2.1.0/browser-bridge-antigravity-2.1.0.zip) | Extract, run `scripts/Install-Antigravity.ps1`, and restart the app |
| Edge / Chrome | [browser-bridge-extension-2.1.0.zip](https://github.com/AshenJyy/browser-bridge/releases/download/v2.1.0/browser-bridge-extension-2.1.0.zip) | Extract and load the unpacked folder in developer mode |

**Automatic pairing on Windows (v2.1.0 and later)** Load the updated DSH plugin or run the Antigravity installer, then load the matching unpacked extension. No token or port entry is required. DSH users can use the standalone extension without installing Antigravity. See the [installation guide in Chinese](docs/INSTALL.zh-CN.md).

## Requirements

- **DSH:** Starting with v2.1.0, any host version with compatible plugin and tool APIs can load the bundle. The v2.0.3 download still has version restrictions.
- **Node.js:** 22+. Windows scripts prefer the runtime bundled with DSH.
- **Edge:** 125+, with the extension loaded in the browser profile you want to control.
- **Antigravity:** the App with plugin support.

The release ZIP includes bundled JavaScript runtime files. Using it does not require Python or installing npm dependencies. DSH uses native tools directly, without agy or an external subagent.

**Verification**  All 17 automated tests passed. Automatic pairing, pause and resume, and token rotation were verified in an isolated Edge profile. Chrome and full host integration remain unverified.

## Browser tools

The 27 `browser_*` tools cover page text, structured snapshots, screenshots, clicks, hovering, typing, keys, scrolling, selection, navigation, waits, uploads, downloads, dialogs, and explicit tab ownership. Screenshot results are images and require a model with image support.

Every operation targets an explicit tab handle. DSH separates ownership by Agent/Session; Antigravity separates it by MCP process. Chats sharing one MCP process do not automatically receive separate identities. Browser internal pages and native system windows are outside the supported scope.

The bridge listens on `127.0.0.1:9224` by default. Windows state and the pairing token live in `%USERPROFILE%\.browser-bridge`. Page contents and screenshots are passed to the selected host and model.

## Repository guide

- [Development guide](docs/DEVELOPMENT.md): source layout, build commands, and release packaging; in Chinese.
- [Protocol](docs/PROTOCOL.md): HTTP, WebSocket, and session details; in English.
- [Legacy entry points](docs/LEGACY.md): Python wrappers and optional Windows launchers; in Chinese.
- [Issues](https://github.com/AshenJyy/browser-bridge/issues): bug reports and feature requests.

Browser Bridge evolved from Antigravity Browser Bridge. It is a community plugin, with original contributions under [MIT-NC](LICENSE) and upstream material under Apache-2.0.
