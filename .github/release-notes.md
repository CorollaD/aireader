## What's new in 0.7.10 / 更新内容

- **Internet Archive works again** / Internet Archive 书源恢复：its OPDS service is gone, so AiReader now reads Internet Archive's own search: browse the most downloaded books, search, and download EPUB, PDF, DjVu or text files (lending-only books are left out). If you added it before, it switches over by itself. / 它的 OPDS 服务已停用，现在改用 Internet Archive 自己的搜索接口：可浏览最热门的书、搜索，并下载 EPUB、PDF、DjVu 或纯文本（只能借阅的书不显示）。之前添加过的会自动切换。
- **Clearer catalog errors** / 书源错误说得更清楚：a catalog that is down for maintenance or busy (5xx), has moved (404) or is refusing for a while (429) now says so, instead of a bare error code. / 书源维护或繁忙（5xx）、地址失效（404）、请求过多（429）时会说明原因，不再只显示错误代码。
- **Reading now** / 正在读：the shelf opens with the books you're in the middle of, with their progress and a Continue reading button. / 书架顶部显示正在读的书，带进度和「继续阅读」按钮。
- **A quieter, more Mac-like interface** / 更接近 macOS 的界面：settings in grouped rows as in System Settings, reading stats as grouped lists, the reader's bottom bar showing the chapter and what's left of it, system blue as the default accent, and no more all-caps labels or gradient AI marks. / 设置改为系统设置那样的分组行，阅读统计改为分组列表，阅读页底部显示章节和本章剩余时间，默认强调色改为系统蓝，去掉全大写标签和渐变 AI 标记。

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
