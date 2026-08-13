# Claude Conversation Annotator

A browser-based tool for annotating Claude AI conversation exports.
Load a conversation, add notes to individual messages, export to Obsidian-ready markdown.

**[→ Live demo](https://navoditdev.github.io/claude-annotator/)**

![screenshot](screenshot.png)

## What it does

- Load a Claude JSON export
- Read the conversation with clean markdown rendering
- Add notes anchored to specific messages
- Export annotated notes as `.md` with YAML frontmatter for Obsidian or Joplin

## How to use

1. Export a conversation from Claude using the [Claude Exporter](https://addons.mozilla.org/en-US/firefox/addon/claude-exporter/) Firefox add-on
2. Open the [live app](https://navoditdev.github.io/claude-annotator/)
3. Load the JSON file
4. Hover any message → click **+ note** to annotate
5. Click **Export notes** → download your `.md` file

## Stack

Vanilla HTML, CSS, JavaScript. No frameworks, no build tools. Deployed on GitHub Pages.
