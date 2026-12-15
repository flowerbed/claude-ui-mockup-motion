# Claude UI Mockup Motion

Animated UI mockups for tech and AI tutorials, made by Claude. You never have to record your screen.

![demo](docs/demo.gif)

## What it does

- **AI chat**: the user types a prompt, hits send, a "Thinking" shimmer plays, and the reply streams in token by token with **bold**, `code`, bullets and code blocks.
- **Browser**: the URL types itself, pages load with a progress bar and staggered blocks, and an animated cursor glides on eased arcs, clicks with a ripple, types into fields and scrolls.
- **Terminal**: commands type in, output prints line by line, and spinners resolve to green ticks alongside progress bars and colour markup.
- **Phone**: notifications stack on the lock screen with a haptic buzz, then it unlocks into an app with taps and a detail screen.
- **Camera**: slow push-ins and eased zoom-to-element moves (e.g. zoom onto the answer as it streams).
- Light and dark themes, any accent colour, window chrome or phone bezel on or off, a gradient stage with a soft shadow, or a **transparent MOV** for compositing.
- Fully generic, with no real product names or logos, so it's safe to use in any video.

## Install

**As a Claude Code plugin**

```
/plugin marketplace add flowerbed/claude-ui-mockup-motion
/plugin install ui-mockup-motion@claude-ui-mockup-motion
```

**Or manually**

```bash
git clone https://github.com/flowerbed/claude-ui-mockup-motion
cp -r claude-ui-mockup-motion/skills/ui-mockup-motion ~/.claude/skills/
cd ~/.claude/skills/ui-mockup-motion && npm install
```

Needs Node 18+ and `ffmpeg` on your PATH. `npm install` pulls in Playwright and its Chromium.

## Example prompts

- "Make a chat animation where I ask the assistant to explain RAG vs fine-tuning and it streams a bulleted answer, then zoom in on the answer."
- "Animate a dark terminal running `npm install`, `npm run build` and a deploy with spinners and a green success line."
- "Show a browser typing northwind.app, scrolling the landing page, then clicking Start free and searching for 'reset API key'."
- "Phone lock screen getting three notifications from my AI agent, then unlock and tap the meeting one. Put a headline next to the phone."
- "Give me the chat mockup as a transparent MOV so I can put it over my talking-head footage."
- "Same terminal animation but vertical 1080x1920 for Shorts."

## Templates

| Template | What you get | Events |
|---|---|---|
| `chat` | AI chat app with sidebar, model badge, composer, thinking indicator and streamed markdown | `user`, `assistant`, `pause` |
| `browser` | Browser with tab, URL bar and generic site blocks (nav, hero, cards, stats, input, list, text, image) | `url`, `move`, `click`, `hover`, `type`, `scroll`, `pause` |
| `terminal` | Terminal with prompt and branch, typed commands, coloured output, spinners and progress bars | `cmd`, `out`, `spin`, `progress`, `clear`, `pause` |
| `phone` | Phone with lock screen, stacked notifications, app list, banners, taps and a detail view | `notify`, `unlock`, `tap`, `back`, `pause` |

## Spec reference (short)

```json
{
  "theme": "dark",
  "accent": "#f97316",
  "title": "Assistant",
  "frame": true,
  "background": "gradient",
  "events": [
    { "type": "user", "text": "Write a retry decorator" },
    { "type": "assistant", "id": "answer", "think": 1.0, "text": "Here you go:\n\n- **Simple**\n- uses `time.sleep`" }
  ],
  "camera": [ { "at": "answer", "offset": 1.5, "zoom": 1.35, "target": "answer" } ]
}
```

Events auto-time one after another (or pin them with `"at"`). The full schema for every template is in
[`skills/ui-mockup-motion/SKILL.md`](skills/ui-mockup-motion/SKILL.md), and the `examples/` folder has six ready-made specs.

## Rendering CLI

```bash
cd skills/ui-mockup-motion
node scripts/render.mjs --page templates/chat.html --spec examples/chat-explain.json --out out/chat.mp4
node scripts/render.mjs --page templates/chat.html --spec examples/chat-explain.json --still 9 --out out/frame.png
node scripts/render.mjs --page templates/terminal.html --spec examples/terminal-deploy.json --alpha --out out/terminal.mov
node scripts/render.mjs --page templates/phone.html --spec examples/phone-notifications.json --width 1080 --height 1920 --out out/phone.mp4
```

Flags: `--width/--height` (1920x1080), `--fps` (30), `--duration`, `--alpha`, `--still <seconds>`.

## Output formats

| Output | How |
|---|---|
| MP4 (H.264) | `--out file.mp4` |
| Transparent ProRes 4444 MOV | `--alpha --out file.mov` |
| WebM (VP9) | `--out file.webm` |
| GIF | `--out file.gif` (render at 1280x720 / 20 fps for a small file) |
| PNG still | `--still 2.5 --out frame.png` |

## How it works

Each template is a plain HTML page whose `seek(t)` function draws the whole UI as a pure function of time:
typing, token streaming, cursor paths, scrolling and the camera are all computed from `t`, with no CSS
animations or timers. A small Playwright script steps through every frame, screenshots it, and pipes the
PNGs into ffmpeg. That makes renders deterministic, frame-accurate and resumable, and Claude can preview
any single moment as a PNG before committing to the full render.

## License

MIT © 2026 AI Samson

---

Part of the Claude Motion Skills collection: 10 repos that turn Claude into a motion designer.
