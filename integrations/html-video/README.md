# html-video integration

Adapter for rendering ecommerce short-form videos with [`nexu-io/html-video`](https://github.com/nexu-io/html-video).

## Role in the ecommerce automation system

Use this package as the video render boundary between ChatbotX workers and the local `html-video` CLI:

```text
research insight → script → TTS voice → storyboard JSON → html-video render → MP4 → review queue → Reels publish
```

The first production target is 9:16 Reels videos for beauty/cosmetic fanpages.

## Runtime assumptions

`html-video` renders animated HTML to real MP4 locally through headless Chromium and ffmpeg. The upstream project documents Node.js, pnpm, ffmpeg, and Chromium/Playwright as prerequisites.

Recommended worker host:

```text
Dell T7810 / local media worker
```

Do not run heavy rendering inside the chatbot request path.

## Environment

```bash
HTML_VIDEO_CLI_BIN=/absolute/path/to/html-video
HTML_VIDEO_WORKSPACE=/data/video-jobs
```

## Example job

```json
{
  "jobId": "beauty-tip-2026-06-30-001",
  "title": "3 mẹo giảm bóng dầu khi trang điểm",
  "aspectRatio": "9:16",
  "width": 1080,
  "height": 1920,
  "fps": 30,
  "voiceoverUrl": "https://cdn.example.com/voice/beauty-tip.mp3",
  "outputPath": "/data/video-jobs/beauty-tip-2026-06-30-001.mp4",
  "scenes": [
    {
      "id": "hook",
      "durationMs": 5000,
      "html": "<section><h1>Da đổ dầu sau 2 tiếng?</h1></section>",
      "voiceoverText": "Da bạn hay đổ dầu chỉ sau hai tiếng trang điểm?",
      "caption": "Da đổ dầu sau 2 tiếng?"
    },
    {
      "id": "tip-1",
      "durationMs": 8000,
      "html": "<section><h2>Dưỡng ẩm mỏng trước nền</h2></section>",
      "voiceoverText": "Hãy dùng một lớp dưỡng ẩm mỏng để nền bám đều hơn.",
      "caption": "Dưỡng ẩm mỏng trước nền"
    }
  ]
}
```

## Worker usage

```ts
import { renderWithHtmlVideo } from "@chatbotx.io/html-video";

await renderWithHtmlVideo(job, process.env.HTML_VIDEO_WORKSPACE ?? "/tmp/html-video");
```

## Next implementation step

Create a BullMQ processor in `apps/worker` that:

1. reads approved storyboard jobs from PostgreSQL,
2. downloads the Vbee/ElevenLabs voice file,
3. calls this adapter,
4. uploads MP4 to object storage,
5. updates status to `pending_review` or `render_failed`.
