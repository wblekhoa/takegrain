# TakeGrain

**English** · [Tiếng Việt](README.vi.md)

A local video studio for you and your AI assistant. Start from an idea, find a style, borrow single techniques from finished films, and copy a ready prompt into the AI you already use. Bring your own MP4s into projects, inspect drafts in the browser, plan posts and review channel results.

![24 of the styles in TakeGrain: watercolour, blueprint, pixel art, silent film, paper cut, charts, product screens and more](docs/images/styles.webp)

**61 styles to start from**: 18 film and documentary, 17 hand-drawn, 11 graphic, 10 in 3D and 5 for screens and data. Each one has a prompt to copy. Two of them, POP. and BLOOM., are also finished films with their full code.

## What it does

| TakeGrain does | TakeGrain does not |
|---|---|
| Suggest a look and techniques for your idea, with the reason for each | Cut or edit your clips |
| Write a prompt and a storyboard for the AI or editor you already use | Generate voices, pictures or video clips |
| Keep your MP4s in projects, with notes, versions and a production checklist | Judge whether a video is good or ready to publish |
| Plan posts on a calendar and read channel numbers you import | Post anything until you connect an account and approve the post |

It needs no account and no API key. You bring the AI assistant.

## Start with an AI assistant

Open the cloned or unzipped folder in an assistant that can read files and run local commands. Paste this into chat. Replace the perfume ad with your own idea if you like.

> Read AGENTS.md and docs/AI.md. Check Node and run node ph.mjs doctor --check. Keep my current data folder. If uninitialized, create the sample workspace. Open the local web app and give me its actual address. Show me where to find my videos, resources and calendar. Use style recipe to explain a 20-second portrait perfume ad. Show me one short test plan. Do not install packages, render, sync external data or publish.

[AI guide](docs/AI.md) · [Install and open TakeGrain](#start) · [Manage an existing video](#bring-your-own-video) · [Plan a post](#plan-a-post)

![TakeGrain, Explore page: start from an idea, a mood or a subject](docs/images/explore.png)

## Start

You need [Node.js 22 or newer](https://nodejs.org/). There is nothing else to install and no API key to add.

```sh
git clone https://github.com/wblekhoa/takegrain.git
cd takegrain
```

No Git? Choose **Code**, then **Download ZIP** and open a terminal in the unzipped folder.

- **Try the samples**. Run `npm start` to open TakeGrain with POP. and BLOOM.
- **Start with your own projects**. Before the first launch, run `node ph.mjs init --empty`, then `npm start`. The resource library is still available.
- **Already using TakeGrain?** Run `node ph.mjs doctor --check` to verify the data folder, then `npm start`. Clones on the same computer can share that folder.

If a browser tab does not open, copy the full local URL printed in the terminal.
The app opens in your browser and runs only on your computer. The interface is in English; choose **VI** at the bottom of the sidebar for Vietnamese. Some longer guides are in Vietnamese only.

Next time, run `npm start` again or double-click `TakeGrain.command` (macOS) or `TakeGrain.cmd` (Windows). Only macOS has been tested so far; if something breaks on Windows or Linux, please [open an issue](https://github.com/wblekhoa/takegrain/issues).

## Try this first

In **Explore**, open **Start with AI**. Choose **Try the sample brief** to see suggestions immediately. Or enter your idea above, review the request and select **Copy for AI**. Paste it into the assistant that has your TakeGrain folder open. The copy button only writes to your clipboard.

1. In **Explore**, enter “20-second vertical perfume ad, glass bottle, no text”. In **Styles**, expand **Suggested recipe** to see the reason for each choice.
2. Choose **Add recipe to mixer**, review the roles and edit the brief. **Copy for AI** prepares a prompt for your own assistant. Planning runs locally without an AI service.
3. Open **What’s inside > Resource quality** to browse cards with prompts. The seeded installation has 118 techniques, 61 styles and 56 short edits with prompts, including two sample films. Counts change with your data.

## Plan a video project

In **Explore**, describe a video such as “20-second vertical perfume ad, glass bottle, no text” and choose **Plan video**. Expand **Recipe** to see the reasons behind each card. Edit the title, frame shape, duration and shots before selecting **Create project**.

Use **All videos > Overview > Production progress** to resume. Tick tasks as you finish them. Editing a shot reopens that shot and the final edit and export checks. Use **Copy for AI** to continue in your assistant. The offline planner uses local rules and up to four shots. Your assistant can [supply its own timed storyboard](docs/AI.md#project-assistant). The checklist never renders, approves or publishes a video.

## Bring your own video

1. Open **All videos**. Drop one standard MP4 (up to 4 GiB) or select **Choose video**. Keep enough disk space for a copy.
2. TakeGrain creates a local draft project with a review copy, reads the dimensions, aspect ratio, average frame rate and duration, and opens the post planner. Reimporting identical bytes reuses the imported project.
3. Pick or create a channel. Enter the topic, caption and time with UTC offset, then **Save draft**. Open **Schedule** and select the post to return to the video. To plan later, close the dialog and use **Overview > Plan a post**.

Your original stays in place. Use a browser-compatible H.264 MP4 if playback fails. For an existing project or raw footage, see the [manual workflow](docs/AI.md#register-an-existing-mp4).

## Plan a post

In **Channels > Profile**, create a manual channel and choose its time zone. In **Write**, save a draft with its planned date and time. Check **Posts**, close Channels and open **Schedule**. Choose week or month. The calendar shows Vietnam time (UTC+7), while Posts uses the profile time zone. A draft can appear on the calendar before it counts as scheduled.

Registering a video does not create a post. A local draft or approval never uploads an MP4. For a manual channel, schedule on the platform separately. Import measurements via **Channels > Data**, then open **Performance**. [Data formats and optional connections](docs/COMMUNICATIONS.md).

`npm start` keeps TakeGrain running in the background. To stop it, run `node ph.mjs stop`. To run in the foreground, use `npm run serve`, open the exact local URL printed by the terminal and press Ctrl+C when finished. The port can vary. Keep the server running while using the browser.

## Useful commands

| I want to | Command |
|---|---|
| Check my setup without changing anything | `node ph.mjs doctor --check` |
| Start without the two sample projects (first run only) | `node ph.mjs init --empty` |
| List my projects | `node ph.mjs list --summary` |
| Build an offline recipe and explain choices | `node ph.mjs style recipe "20s vertical perfume ad, no text"` |
| Get style ideas for a brief | `node ph.mjs style suggest "a cozy coffee shop"` |
| Mix a material with a camera move offline | `node ph.mjs style mix "Perfume" glass-product motion-3d-camera-orbit` |
| Check resource quality and possible duplicates | `node ph.mjs resources audit` |
| Find techniques with individual guidance | `node ph.mjs find "transition" --kind technique --min-level 2` |
| Search techniques and tools | `node ph.mjs find "Three.js"` |
| Mix two films | `node ph.mjs style mix "Coffee shop" POP.=Camera "BLOOM.=Material"` |
| Create a new project | `node ph.mjs new morning "Morning coffee"` |
| Get newer styles from public GitHub sources | `node ph.mjs sources sync` |

## Your data

Your projects live in `~/TakeGrain/Data`, outside this folder, so updating the app does not touch them. If you already have a `Production House` folder, the app keeps using it. Use `node ph.mjs use "/full/path/to/a-new-folder"` to choose another place. Keep personal files out of this repository.

To update, run `git pull --ff-only`, then `node ph.mjs stop`, then `npm start`.

## Two finished films to take apart

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/films-still.webp">
  <img src="docs/images/films.webp" width="1200" alt="Moments from POP. and BLOOM.: a toy robot, a ball on a track, a smiling flower and a wall of coloured pegs">
</picture>

**POP.** and **BLOOM.** are 35-second 3D toy films with their full scene code, music and recipes. They are examples of the workflow, not the look your video has to have. The other 59 styles are a prompt and an illustration: you make the film with your own AI or editor.

## What is included

- Two sample films, 59 other styles, 1,858 techniques, 56 short editing styles, 22 templates and 21 tool and method notes. Of the techniques, 118 have a prompt written for TakeGrain; the other 1,740 are a name and a link, and the method stays at its source. Sound cards describe how to make a sound: no sound files are included.
- Channel planning with CSV import. YouTube and Buffer connections are optional, and you connect your own accounts.
- **References**, **Showcase** and **Sound** start empty. Your own material goes there.

Rendering new 3D scenes needs extra tools; see [the AI guide](docs/AI.md). Saving a recipe from a finished video needs FFmpeg.

## More

- [Work with an AI assistant](docs/AI.md)
- [Channels, schedule and results](docs/COMMUNICATIONS.md) (Vietnamese)
- [Full guide](README.vi.md) (Vietnamese)
- Contributors: run `npm test` and `npm run privacy` before you share a change. `npm run test:ui` also needs Chrome and Playwright.

## Rights and credits

[MIT](LICENSE) © 2026 Lê Khoa. Material from other sources keeps its own terms; see [third-party sources and terms](docs/THIRD-PARTY.md).
