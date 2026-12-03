# Grok run review

Grok run review is a website that shows what Grok Bot did and how many tokens it used. I wanted to see if I could get the same result with fewer tokens.

### How to use it

Click Try the sanitized sample to see what a run looks like. To review your own run, finish a task in Grok Bot. Then copy the prompt under Run trace JSON, send it to Grok Bot, and paste its reply into the site.

Go to [Cursor Usage](https://cursor.com/dashboard/usage), click Export CSV above the events table, and drop the file on the page. The app counts all Grok Bot events in the file, so use a CSV that only covers the run you want to review.

Click Write an optimization prompt to get a revised prompt. Paste it into Grok Bot and try the same task again.

### What I’m most proud of

My favorite part is Saved runs. I can see which steps changed and how many tokens each run used. I can also check both runs against the same goal to see if the new prompt still does what I asked.

### How to run it

Use Node.js 22.12 or newer. Run these commands from the project folder.

```sh
npm install
npm run dev
```

Open the link printed in your terminal. You can try the sample and compare runs without an API key.

### Secrets

You only need an OpenAI key to write a new prompt. Copy `.env.example` to `.env.local`, fill in `OPENAI_API_KEY`, and restart the app. If you deploy on Vercel, add the key in the project settings. The key stays on the server, and Git ignores `.env.local`.

### How I used AI

I used Cursor to help build the dashboard, read the run and usage files, and connect the app to OpenAI. Cursor is credited in the [dashboard commit](https://github.com/a-gupta123/grokoptimization/commit/9c2adddf5a5b0a013f49e9f4f1a67d6db2302255) and the [OpenAI integration commit](https://github.com/a-gupta123/grokoptimization/commit/e6e40bde344b5d0fe0aa8b796ff1d7201b57a2bf).
