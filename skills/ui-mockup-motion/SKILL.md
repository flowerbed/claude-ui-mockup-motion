---
name: ui-mockup-motion
description: Make animated, unbranded UI mockups for tech and AI tutorial videos, rendered to MP4, transparent MOV, GIF or PNG. Covers an AI chat app (the user types a prompt, the assistant thinks and then streams its reply token by token with bold, code and bullets), a browser (URL typing, pages loading, an animated cursor that moves, clicks with a ripple and scrolls), a terminal (commands typing, output printing, spinners, progress bars, coloured success lines) and a phone (notifications stacking on the lock screen, unlocking into an app, taps). Supports camera push-ins and zooms onto any element. Use whenever someone asks to "animate a chat window", "fake a ChatGPT-style conversation", "show the AI typing its answer", "make a terminal animation", "animate npm install", "screen-recording style mockup", "browser demo with a cursor clicking", "phone notification animation", "B-roll of an app for my tutorial", or wants UI footage without recording a real screen.
---

# UI Mockup Motion

Turns a small JSON script into a polished, deterministic UI animation: a desktop window (or phone) on a soft
gradient stage, with typing, streaming, cursor moves, clicks, scrolling and camera moves. Everything is generic,
with no real product names or logos, so it is safe for any video.

## One-time setup

```bash
cd "<folder containing this SKILL.md>"   # e.g. ~/.claude/skills/ui-mockup-motion
npm install                               # installs Playwright (Chromium). ffmpeg must be on PATH.
```

## Pick a template

| Template | Use it for | Event types |
|---|---|---|
| `chat` | AI assistant conversations | `user`, `assistant`, `pause` |
| `browser` | websites, sign-up flows, "click here" tutorials | `url`, `move`, `click`, `hover`, `scroll`, `type`, `pause` |
| `terminal` | installs, builds, deploys, CLI tools | `cmd`, `out`, `spin`, `progress`, `clear`, `pause` |
| `phone` | notifications, mobile apps, "your agent pings you" | `notify`, `unlock`, `tap`, `back`, `pause` |

## Common spec fields (all templates)

```jsonc
{
  "template": "chat",            // for your own bookkeeping; the --page flag picks the template
  "theme": "light",              // "light" | "dark" (terminal defaults to dark)
  "accent": "#6d5efc",           // buttons, carets, highlights, wallpaper tint
  "title": "Assistant",          // window title (chat / terminal)
  "frame": true,                 // false = no window chrome / no phone bezel
  "background": "gradient",      // "gradient" | any CSS colour/gradient | {"colors": ["#dbeafe", "#fce7f3"], "angle": 135}
  "font": "Inter",               // optional UI font family
  "window": {"width": 1480, "height": 900},   // optional window size override (desktop templates)
  "scale": 1,                    // optional scale of the window/phone
  "typeSpeed": 18,               // characters per second when typing
  "start": 1.0,                  // when the first event starts (after the window flies in)
  "gap": 0.5,                    // pause between auto-timed events
  "tail": 1.6,                   // hold after the last event before the outro
  "hold": false,                 // true = no fly-out at the end
  "intro": true,                 // false = window is already on screen at t=0
  "duration": null,              // optional fixed duration; default = auto from the events
  "camera": { "push": 0.04, "moves": [ { "at": "answer", "offset": 1.5, "zoom": 1.4, "target": "answer", "dur": 1.4 }, { "at": 12, "reset": true } ] },
  "events": [ ... ]
}
```

Events run one after another. Add `"at": 3.2` to pin an event to an absolute time, `"gap": 1.2` to change the
pause before it, and `"id": "name"` so camera moves can refer to it (`"at": "name"`, plus `offset` in seconds) and
zoom onto it (`"target": "name"`).

**Camera.** `camera` is a list of moves (or `{ "push": 0.05, "moves": [...] }` for a slow push-in over the whole
clip). Each move: `at` (seconds or event id), `offset`, `dur` (1.2), `zoom` (1 = full frame), and a focus:
`target` (an event id, a named target below, or any CSS selector), `point: [x, y]` (0..1 of the frame), or
`reset: true` to return to the full frame. Moves ease in and out and never show past the stage edges.

## chat

Extra fields: `model` ("Assistant"), `badge` ("Pro"), `placeholder`, `hint` (footer text or `false`), `sidebar`
(`false` hides it), `history` (sidebar titles), `userName`, `thinkingLabel` ("Thinking"), `think` (default
thinking seconds), `streamSpeed` (tokens per second, 34).

- `{"type":"user","text":"...","typeSpeed":20,"instant":false}`: types into the input, presses send, and the bubble flies into the thread.
- `{"type":"assistant","text":"...","think":1.2,"speed":34}`: a thinking shimmer, then the reply streams token by token.
  Markdown-ish: `**bold**`, `` `code` ``, `- bullets`, `1. numbered`, `# heading`, blank line = new paragraph, and
  fenced code blocks with three backticks (use `\n` inside JSON).

Named targets: `input`, `header`, `last` (the newest message), `window`, plus event ids.

## browser

Pages: `"pages": [{ "url": "northwind.app", "title": "Tab title", "blocks": [...] }, ...]` (or `page` + `url` for one).
Blocks (`kind`): `nav` {brand, items, cta, ctaId}, `hero` {eyebrow, title, subtitle, button, secondary, image: true},
`cards` {title, items:[{title,text,id}], columns}, `stats` {items:[{value,label}]}, `input` {id, placeholder, button},
`text` {title, text: [paragraphs] or lines: 4}, `image` {height}, `list` {title, items:[{title,text,badge,id}]}, `footer`.
Any block can have an `id`.

Click targets (for `target`): `nav-cta`, `hero-button`, `hero-secondary`, `hero-image`, `card-0..n`, `row-0..n`,
the input's id (default `input`) and `<id>-button`, or a custom `id` on an item. `target` can also be `[x, y]`
(0..1 of the page viewport).

- `{"type":"url","text":"northwind.app","page":0}`: types into the address bar, loads that page (progress bar, staggered blocks).
  Starts from a blank "new tab" if the first event is a `url`.
- `{"type":"move","target":"hero-button","dur":0.8}`: the cursor glides on an eased arc (hand cursor over clickable things).
- `{"type":"click","target":"search","navigate":1}`: moves there if needed, then press, ripple and pressed state. `navigate` loads page n.
- `{"type":"type","text":"...","target":"search"}`: types into a page input (defaults to the last clicked input).
- `{"type":"scroll","by":500}` or `{"type":"scroll","to":0,"dur":1}`.
- `{"type":"hover","target":"card-1","hold":0.6}`.

Other fields: `cursor: false`, `cursorStart: [0.6, 0.7]`, `newTabPlaceholder`. Named targets for the camera: `url`, `cursor`, `window`.

## terminal

Fields: `prompt` ("~/project"), `branch` (e.g. "main"), `symbol` ("❯"), `fontSize` (23), `idlePrompt` (true).
Colour markup in any text: `[green]ok[/]`, `[red]`, `[yellow]`, `[blue]`, `[cyan]`, `[magenta]`, `[dim]`, `[bold]`, `[accent]` (nestable).

- `{"type":"cmd","text":"npm install"}`: types after the prompt with a block cursor.
- `{"type":"out","lines":["line", "[green]✓[/] done"],"interval":0.07}`: prints line by line.
- `{"type":"spin","text":"Building","done":"Built 48 files","dur":1.8,"fail":false,"time":"1.8s"}`: a spinner that resolves to ✓ (or ✗).
- `{"type":"progress","text":"Downloading","dur":2,"width":28}`: an animated progress bar.
- `{"type":"clear"}` clears the screen.

## phone

Fields: `time` ("9:41"), `date`, `wallpaper` (CSS), `unlocked` (start inside the app), `caption`
{kicker, title, text} puts a headline next to the phone, and `app` {title, subtitle, search, searchPlaceholder,
items:[{title, text, time, unread, color, icon, id}]}.

- `{"type":"notify","app":"Agent","title":"Inbox triaged","body":"...","color":"#34c759","time":"now"}`: stacks on the lock screen (with a haptic buzz), or drops in as a banner when unlocked (`hold` seconds).
- `{"type":"unlock"}`: the lock screen slides away and the app list staggers in.
- `{"type":"tap","target":"item-1","open":{"title":"...","meta":"...","text":["..."],"button":"..."}}`: a touch indicator, then optionally pushes a detail screen. `{"type":"back"}` pops it.

## Render

```bash
# preview one frame (always do this first, then Read the PNG to check it)
node scripts/render.mjs --page templates/chat.html --spec examples/chat-explain.json --still 6 --out out/check.png
# final video (duration comes from the events automatically)
node scripts/render.mjs --page templates/chat.html --spec my-spec.json --out out/chat.mp4
# transparent overlay for editing (ProRes 4444 with alpha): the stage disappears, the window + shadow stay
node scripts/render.mjs --page templates/terminal.html --spec my-spec.json --alpha --out out/terminal.mov
# vertical / square / smaller
node scripts/render.mjs --page templates/phone.html --spec my-spec.json --width 1080 --height 1920 --out out/phone-vertical.mp4
# GIF (render smaller for size)
node scripts/render.mjs --page templates/browser.html --spec my-spec.json --width 1280 --height 720 --fps 20 --out out/demo.gif
```

Flags: `--fps` (30), `--duration` (override), `--width/--height` (1920x1080).

## Workflow

1. Pick the template and write the spec (start from the closest file in `examples/`).
2. Render 2-3 stills at key moments (mid-typing, mid-stream, after a click) and **look at them** with Read.
   Check that text isn't clipped, the zoom frames the right thing, and the pacing works.
3. Fix the spec (speeds, `gap`, `think`, camera `offset`) and re-check.
4. Render the MP4 (or the `--alpha` MOV for compositing).

Tips: keep chat replies under ~90 words so they stream in a few seconds; `streamSpeed` 40-60 for long answers.
Zoom 1.3-1.5 reads well on YouTube. Use `theme: dark` + a warm accent for "developer" vibes.

## Editor tips

- The `.mov` from `--alpha` has a real alpha channel: drop it on a track above your footage in Premiere,
  Resolve or Final Cut and the window floats over your video with its soft shadow.
- Want just the window with no stage? Render with `--alpha` and scale/position it in your editor.
- Everything is deterministic, so re-rendering after a text tweak gives identical timing.
