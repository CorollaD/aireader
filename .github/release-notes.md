## What's new in 0.7.9 / 更新内容

- **Unified interface & visual fixes** / 界面统一与细节修复：resolved CSS layer conflicts across reader chrome, bookmark highlights, dark-mode theme/accent pickers, scrollbars and mobile bottom sheets; unified buttons, toggles, form fields, loading indicators and typography weights across all dialogs and panels. / 修复阅读器工具栏样式层冲突、书签高亮颜色、深色模式下主题与强调色选择器、滚动条及移动端底部弹窗等细节问题；全站统一按钮、开关、表单、加载状态与字重层级。
- **Shelf improvements** / 书架体验优化：responsive book grid and sortable list view columns, separated "Study & discover" sidebar section, cleaner per-group menus, search shortcut (`⌘/Ctrl+K`, `/`) with clear button and full-text match jump chip, plus improved keyboard and touch accessibility. / 优化自适应书架网格与可排序列表视图，侧栏拆分「学习与发现」分区并收拢分组操作菜单，搜索框新增快捷键（`⌘/Ctrl+K`、`/`）、清空按钮与书内匹配直达入口，并完善键盘与触屏可达性。
- **Reader & AI panel polish** / 阅读器与 AI 面板打磨：compact PDF fit menu, unified in-book search panel with keyword highlighting, responsive wrapping selection toolbar, touch-friendly focus mode exit, collapsible typography customization in the `Aa` popover, cleaner AI panel header & responsive card grids, and delete confirmations for bookmarks, notes and cards. / 精简 PDF 顶栏缩放菜单，书内搜索面板补齐统一顶栏与关键词高亮，划词工具栏支持换行防溢出，专注模式增加退出提示与触屏退出按钮，`Aa` 面板支持折叠精细排版项，优化 AI 面板顶栏与卡片网格，并为删除书签、笔记和闪卡增加防误触确认。
- **Settings, Review, Stats & OPDS** / 设置与功能页升级：sticky save bars and unsaved indicators for AI & Sync settings, clickable model presets, flashcard review progress bar & color-coded ratings, stats loading state & edge-clamped calendar tooltips, and clickable breadcrumbs in online catalogs. / AI 与同步设置新增未保存提示与粘性底栏，模型选择改用快捷预设标签，闪卡复习新增进度条与语义评分色，阅读统计补全加载态与日历浮标防裁切，在线书库支持多级面包屑导航。

**Requirements** / 系统要求：macOS 11 or later (macOS 10.15 is no longer supported); iOS 16.4 or later. / 需要 macOS 11 及以上（不再支持 macOS 10.15）；iOS 16.4 及以上。

**Phones (preview)** / 手机版（预览）：an Android APK and an iOS Simulator build are attached for testing; they haven't been tried on real phones yet. The APK is signed with a key made for this build, so uninstall an earlier test version before installing it. / 附带 Android APK 和 iOS 模拟器版供测试，尚未在真机上试过。APK 用本次构建生成的密钥签名，安装前请先卸载之前的测试版。

**Known limits** / 已知限制：online reading voices have been tested with sample audio only, not yet against each service. / 在线朗读语音只用示例音频测过，还没有逐一连接各服务实测。

## Downloads / 下载

| System / 系统                       | File / 文件                                                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| macOS, Apple silicon (M1 and later) | `AiReader_*_aarch64.dmg`                                                                |
| macOS, Intel                        | `AiReader_*_x64.dmg`                                                                    |
| Windows 10/11                       | `AiReader_*_x64-setup.exe` or `AiReader_*_x64_en-US.msi`                                |
| Linux                               | `.AppImage`, `.deb` (Debian/Ubuntu) or `.rpm` (Fedora)                                  |
| Android 8+ (preview / 预览)         | `AiReader_*_android.apk`                                                                |
| iOS Simulator (preview / 预览)      | `AiReader_*_ios-simulator.zip` — unzip, then `xcrun simctl install booted AiReader.app` |

## First launch / 首次打开

- **macOS** (not code-signed / 未签名): open the app once; when macOS blocks it, go to **System Settings → Privacy & Security** and click **Open Anyway**. Or run `xattr -dr com.apple.quarantine /Applications/AiReader.app` in Terminal.
  先打开一次，被拦截后到「系统设置 → 隐私与安全性」点击「仍要打开」；或在终端运行上面的命令。
- **Windows**: if SmartScreen appears, click **More info → Run anyway**.
  出现 SmartScreen 提示时，点击「更多信息 → 仍要运行」。
- **Linux AppImage**: `chmod +x AiReader_*.AppImage` before running. / 运行前先加上可执行权限。

## Verify downloads / 校验文件

`SHA256SUMS.txt` lists the SHA-256 checksum of every file. / `SHA256SUMS.txt` 列出了每个文件的 SHA-256 校验值。

```sh
sha256sum --ignore-missing -c SHA256SUMS.txt          # Linux
shasum -a 256 --ignore-missing -c SHA256SUMS.txt      # macOS
```

Windows (PowerShell): `Get-FileHash AiReader_*_x64-setup.exe` and compare with the file. / 用 `Get-FileHash` 计算后与文件中的值对比。
