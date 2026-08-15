// ===== 添加歌曲，只改这里 =====
// 步骤：
//   1) 把 mp3 文件放进本风格文件夹（和这个 HTML 同一目录）
//   2) 在下面数组里加一行：{ file:"文件名.mp3", name:"显示名", sub:"副标题(可选)" }
//   3) 保存本文件，刷新网页即可，不用改 HTML
// 注意：file 只写文件名；如果 mp3 没放进来，网页会显示"待放入"占位，不会报错。
window.STYLE_TRACKS = [
  { file: "Frayed_Pulse_94_bpm_4_4_Ab大调.mp3", name: "Frayed Pulse", sub: "94 BPM · 4/4 · Ab 大调" },
  { file: "Muddy_Chord_109_bpm_4_4_F大调.mp3", name: "Muddy Chord", sub: "109 BPM · 4/4 · F 大调" }
];
