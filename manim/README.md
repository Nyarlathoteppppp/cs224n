# 分步视频

每部视频的分镜、字幕和网页逐步讲解保存在 `plans/<视频 ID>.md`。画面的数值、坐标与步骤变换在 `diagrams.py`。网页从 `data/videos.js` 读入与成片同步的时间戳，视频与封面在 `media/lessons/`。

## 重渲染

本项目成片使用 Python 3.12、Manim Community 0.22.0、FFmpeg 和 BasicTeX。系统需能调用 `ffmpeg`、`latex` 和 `dvisvgm`。中文字体默认为「苹方-简」，其他系统可通过 `MANIM_CJK_FONT` 指定已安装的中文字体。进入项目根目录，在装有 Manim 的 Python 环境中运行命令。

```sh
python manim/render.py --jobs 2
```

例如，只重做「RNN 梯度消失」和「RoPE 位置旋转」可运行以下命令。

```sh
python manim/render.py rnn-vanishing rope-rotation
```

脚本先渲染 1280×720、15 fps 的画面，再转为 H.264 MP4，提取 JPEG 封面，最后将 Manim 实际时间写入网页数据。生成文件可直接通过本地 `index.html` 播放。原生播放键连续播放全片，点步骤会播放到下一步前停下。每一步的讲解也能在视频下方阅读。
