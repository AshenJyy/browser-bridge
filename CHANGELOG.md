# 更新记录

## [2.1.0](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.1.0)

- Windows 上加载 DSH 插件或安装 Antigravity 插件时注册 Edge、Chrome 本机通信组件。扩展自动配对，令牌失效后重新同步。
- 已连接时只显示状态、受控标签页和暂停操作。后台推送状态，重复保存相同配置保留当前会话。
- 取消 DSH 宿主及其提供的 MCP 客户端、Schemastery 的版本范围限制。
- 压缩独立运行文件，扩展握手版本改为读取清单。
- 扩展新增 nativeMessaging 权限及固定 ID。升级时停用旧版并加载新目录。

## [2.0.3](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.0.3)

- 适配 DSH Desktop 0.2.2-rc.1，版本范围覆盖 0.2.1（rc.3 起）和 0.2.2（rc.1 起）至各自正式版。
- 放宽 Schemastery peer 依赖至 3.18.5 / 3.19.x，工具与截图继续使用宿主提供的官方适配接口。
- 配对修复可识别 DSH Desktop Electron Node 进程，并继续限定为已知桥接服务入口。
- 服务状态增加不含令牌的近期连接诊断，区分握手超时、令牌不符和协议不符。

- 整理中英文首页、下载入口和文档导航。
- 补充源码目录、构建流程、版本约定和旧版启动入口说明。
- 将英文首页和更新记录纳入后续发布包与 App 安装器的文档清单。
- 保留现有脚本路径和浏览器控制逻辑。

## [2.0.2](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.0.2)

- DSH 宿主与 `@deepseek-ai/dsh-mcp-client` peer 依赖范围改为 `>=0.2.1-rc.3 <=0.2.1`，允许后续 `0.2.1-rc.*` 和 `0.2.1` 正式版，无需逐个登记。
- 开发依赖继续固定在 rc.3。
- 更新安装说明与 DSH、Antigravity 发布包。

## [2.0.1](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.0.1)

- DSH 通过原生插件调用工具，Antigravity App 通过独立 MCP 插件调用，不再依赖 agy 子代理。
- Windows 默认状态目录统一为 `%USERPROFILE%\.browser-bridge`，避开 AppData 路径重定向造成的令牌分歧。
- 增加旧令牌迁移和配对修复入口，明确报告凭据不一致与端口占用。
- 完善 Antigravity App 安装脚本与预打包运行文件。

## [2.0.0](https://github.com/AshenJyy/browser-bridge/releases/tag/v2.0.0)

- 从 Antigravity Browser Bridge 重构为 DSH、Antigravity 共用的 Node.js 桥接服务。
- 统一 `browser_*` 工具、Edge MV3 扩展、会话身份和标签归属。
- 提供页面读取、截图、网页操作、文件与对话框工具。
- 引入令牌认证、任务队列、超时与断线处理。

上述 2.0.x 发布已构建和打包，未运行自动化测试或双宿主端到端验收；2.0.2 的扩展版本范围也未逐版本验证。
