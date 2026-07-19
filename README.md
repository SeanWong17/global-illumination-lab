# SOLARIS // 全球光照演算

[简体中文](README.md) | [English](README.en.md)

[在线访问 SOLARIS](https://seanwong17.github.io/global-illumination-lab/)

一个基于 Three.js 与 GPU 着色器的全球昼夜光照模拟器。日期、UTC 时间和城市观测站会共同驱动太阳直射点、晨昏带、城市夜光、云层与当地日出日落数据。

默认的数字图谱风格使用 Natural Earth 1:50m 数据绘制大陆、海洋、海岸线与国家边界，也可切换回卫星影像。观测站既支持预设全球城市，也支持直接点击地球创建任意经纬度的自定义观测点。

时间控制器支持实时同步、暂停演算、加速演算以及 UTC/观测地当地时间切换。城市、坐标、时间、显示模式和图层状态会写入 URL，顶部分享按钮可复制当前场景的可复现链接。窄屏设备使用可切换的数据面板和折叠显示设置，保留完整观测与遥测功能。

界面支持简体中文和英文，会优先读取分享链接中的 `lang` 参数，其次读取本地偏好和浏览器语言。工具栏中的语言按钮可随时切换，分享链接会保留当前语言。

## 界面预览

桌面端提供完整的观测、遥测和场景控制界面：

![SOLARIS 桌面端全球光照演算界面](docs/images/solaris-desktop.jpg)

移动端将数据面板与显示设置收拢为适合触屏操作的响应式布局：

<img src="docs/images/solaris-mobile.jpg" alt="SOLARIS 移动端英文界面" width="390" />

## 本地运行

```bash
npm install
npm run dev
```

## 测试

`npm test` 会校验儒略日、春分、夏至、直射点高度角、当地日历日期、昼长格式和夏令时换算。

开发服务运行时，可用 `npm run test:e2e` 执行桌面、平板、手机、横屏与短屏视口的 WebGL 像素、布局、时间状态、坐标输入、URL 恢复、渲染模式和可访问性检查。

## 开源协议

本项目采用 [MIT License](LICENSE)，第三方数据与视觉资源的说明见 [ATTRIBUTION.md](ATTRIBUTION.md)。
