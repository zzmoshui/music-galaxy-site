// ===== 添加歌曲，只改这里 =====
// 步骤：
//   1) 把 mp3 文件放进本风格文件夹（和这个 HTML 同一目录）
//   2) 在下面数组里加一行：{ file:"文件名.mp3", name:"显示名", sub:"副标题(可选)" }
//   3) 保存本文件，刷新网页即可，不用改 HTML
// 注意：file 只写文件名；如果 mp3 没放进来，网页会显示"待放入"占位，不会报错。
window.STYLE_TRACKS = [
  { file: "Cruise.mp3", name: "G-Funk · Cruise", sub: "94 BPM · Bb · West Coast" },
  { file: "WestSideSlowBounce.mp3", name: "G-Funk · West Side Slow Bounce", sub: "95 BPM · Eb小调 · P-Funk Roots" }
];
