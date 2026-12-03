# Video Controller · 视频精确控制面板

面向移动端的 HTML5 网页视频用户脚本。检测到视频后，脚本会在页面底部显示液态玻璃悬浮面板，方便在触屏上快进快退、调倍速和跳到指定时间。

## 截图

<p>
  <img src="docs/screenshots/speed-menu.jpg" width="340" alt="深色控制面板展开倍速菜单，选中 1.5 倍速">
  <img src="docs/screenshots/seek-panel.jpg" width="340" alt="浅色控制面板打开时间输入框，准备跳转到 0:26">
</p>

截图拍摄于 Chrome 移动视口。演示画面取自《Big Buck Bunny》，© 2008 Blender Foundation / www.bigbuckbunny.org。[影片授权说明](https://peach.blender.org/about/) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

## 安装

打开 [脚本原文](https://raw.githubusercontent.com/wen2so/video-controller/main/video_controller.js)，下载或复制完整的 `video_controller.js`。

- **Android 和桌面浏览器**　安装 [Tampermonkey](https://www.tampermonkey.net/)。Android 可使用 Firefox。打开管理面板并新建脚本，用复制的完整内容替换模板，保存并启用。
- **iOS / iPadOS**　在 Safari 启用 [Userscripts](https://github.com/quoid/userscripts)，将下载的文件命名为 `video_controller.user.js`，放入应用的脚本目录，并允许扩展在目标网页运行。

安装后刷新包含视频的网页。同一页有多个视频时，先点一下要控制的视频。

## 使用

| 操作 | 用法 |
| --- | --- |
| 快进或快退 | 点前进或后退按钮，每次移动 5 秒。 |
| 指定时间跳转 | 点面板上的时间，输入 `90`、`1:30`、`1:02:30` 或 `90.5`，再点箭头确认。 |
| 调整倍速 | 点当前倍速，在 0.5× 到 3× 的 8 档预设中选择。打开「更多」里的倍速锁定，可在播放器重设倍速后恢复所选速度。 |
| 网页全屏 | 在「更多」里点全屏图标，控制面板会随视频保留。 |
| 切换主题 | 在「更多」里点主题图标，切换浅色或深色。长按图标可恢复自动配色。 |
| 收起和移位 | 点最左侧的按钮收起面板。收起后，可以拖动悬浮按钮改变位置。 |

## 许可证

[MIT](LICENSE)
