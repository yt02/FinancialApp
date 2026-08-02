# Financial App Development Guide

这是一份面向开发者的快速上手指南，包含了如何正确启动、运行、测试以及排查常见问题的标准流程。

## 🚀 1. 正确启动 Android 模拟器 (核心重点)

由于在 Windows 环境下，Expo 自动拉起 Android 模拟器可能会因为 ADB 僵尸进程或端口冲突而卡住，**最稳妥的最佳实践是：永远先手动启动模拟器，然后再启动项目。**

### 步骤一：开机
**方法 A (推荐)：**
1. 打开 **Android Studio**。
2. 点击右侧工具栏的 `Virtual Device Manager`（设备管理器）。
3. 找到您的模拟器设备（例如 `Medium_Phone_API_35`），点击绿色的 **▶ (Play)** 按钮。
4. 等待模拟器完全开机并进入 Android 桌面。

**方法 B (命令行)：**
在终端运行以下命令：
```bash
emulator -avd Medium_Phone_API_35
```

### 步骤二：运行 Expo 服务并连接
确保模拟器已经完全启动后，打开您的项目终端：
1. 运行开发服务器：
```bash
npm start
```
2. 当终端打印出二维码和菜单项后，在键盘上**按下 `a`** 键。
3. Expo 此时会立刻识别到已经开机的模拟器，并自动为您安装/打开应用。

---

## 🛠️ 2. 其他运行方式

### 运行在真实的 Android 手机上
如果您想在自己的手机上调试，这会是更流畅的体验：
1. 在手机应用商店下载 **Expo Go** App。
2. 确保手机和电脑连接在**同一个局域网 (Wi-Fi)** 下。
3. 在电脑终端运行 `npm start`。
4. 使用手机上的浏览器或相机扫描终端中的二维码，应用将直接在手机上打开。

### 在浏览器中运行 (Web 模式)
如果您想快速测试 UI 或逻辑：
```bash
npm run web
```
*(注意：Web 端不支持如相机扫码或原生 Google 登录等纯原生功能)*

---

## 🧪 3. 测试与代码质量检查

### 运行单元测试
本项目使用了 Jest 作为测试框架，运行以下命令执行所有测试用例：
```bash
npm test
```

### 运行类型检查 (TypeScript)
在提交代码前，建议运行 TypeScript 类型检查，确保没有类型报错：
```bash
npm run typecheck
```
这会在不生成编译文件的情况下，快速扫描整个代码库的类型安全。

---

## ⚠️ 4. 常见问题与排错 (Troubleshooting)

### Q1: 按了 `a` 之后，一直卡在 `Opening on Android...` 没反应怎么办？
**原因**：通常是因为后台积压了太多卡死的 `adb.exe` 进程，导致通信端口 (5037) 被堵塞。
**解决办法**：
1. 打开 Windows 系统的**命令提示符 (cmd)** 或 **PowerShell**。
2. 强制关闭所有卡死的 ADB 进程：
   ```bash
   taskkill /F /IM adb.exe
   ```
3. 关掉您当前正在运行的 Expo 终端（按 `Ctrl+C` 两次）。
4. 确保模拟器依然开着。
5. 重新运行 `npm start`，然后再按一次 `a` 即可。

### Q2: 提示 `unable to connect to adb daemon on port: 5037`？
跟 Q1 是同样的问题。杀掉所有的 `adb.exe`，然后运行 `adb start-server` 重新启动服务即可恢复。
