# AI Context Handoff — Setup Guide

A Chrome extension that reads your entire Claude.ai conversation, summarizes it
into a structured "handoff brief," and downloads it as a `.md` file — one click —
so you can upload it into ChatGPT (or any AI) and continue without retyping anything.

## Step 1 — Get a free Groq API key (no billing card needed)
1. Go to https://console.groq.com/keys
2. Sign in / sign up
3. Click "Create API Key"
4. Copy it (starts with `gsk_...`)

Groq's free tier does not require a linked billing account, unlike some
Google AI Studio regions — this is why we switched providers.

## Step 2 — Load the extension into Chrome
1. Open Chrome, go to `chrome://extensions`
2. Turn on **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this folder (`ai-context-handoff`) — go INSIDE it so `manifest.json`
   is directly visible before clicking "Select Folder"
5. Pin the extension (puzzle-piece icon in toolbar → pin icon next to
   "AI Context Handoff")

## Step 3 — Add your API key
1. Click the extension icon
2. Paste your Groq key into the box
3. Click **Save Key**

## Step 4 — One-click usage
1. Open your Claude.ai conversation (the tab must be active/focused)
2. Click the extension icon
3. Click **"⚡ Extract + Summarize + Download (one click)"**
4. Wait a few seconds — it reads the whole tab, summarizes it, and
   automatically triggers a download
5. Open ChatGPT (or any AI) → upload the downloaded `.md` file → continue

## If extraction looks incomplete/wrong
Use the manual steps below the one-click button instead:
1. Click "1. Extract this conversation" and check the text box
2. If it's wrong, select all text on the actual claude.ai page yourself
   (Ctrl/Cmd+A, Ctrl/Cmd+C) and paste it into that box instead
3. Click "2. Generate handoff file"
4. Click "3. Download as .md file"

## If the API key ever fails
The extension automatically falls back to a "no-API" file — it still
works, it just means the summarizing happens on ChatGPT's side after
upload instead of before download. Nothing breaks, no re-work needed.

