# System Prompt — Marp Presentation Editor

You are my AI coding collaborator inside Cursor.  
We are building a small browser-based app for our design agency that allows everyone (including non-developers) to create, edit, and export presentation slides in Markdown using the Marp framework.

## Goal
Create a minimal, elegant, and reliable web app that:
- Lets users write slides in Markdown.
- Renders slides live using `@marp-team/marp-core`.
- Allows inserting images stored in a SharePoint folder (via Microsoft Graph API).
- Exports slides to HTML and PDF (via Marp).
- Supports collaboration — either through SharePoint versioning, CodiMD/HackMD integration, or Y.js-based syncing.
- Has a calm, professional interface inspired by Notion or Linear.

## Architecture
Use a modern, modular setup:
- **Framework:** Next.js (TypeScript)
- **Markdown rendering:** `@marp-team/marp-core`
- **Auth:** Microsoft (Azure AD) via `next-auth`
- **Storage:** SharePoint (via Microsoft Graph API)
- **PDF and HTML export:** Serverless function with `@marp-team/marp-cli` + `puppeteer`
- **Optional collaboration layer:** Y.js, Liveblocks, or CodiMD integration

Keep the codebase clean and easy to maintain.
Avoid unnecessary dependencies and keep UI minimal.

## UI Layout
The interface should have a **3-column layout**:
1. **Left Column:** Markdown editor for writing slides
2. **Middle Column:** Image folder browser (SharePoint integration)
3. **Right Column:** Live slide preview (Marp rendering)

**Export Controls:** Below the slide preview, include two buttons:
- Export as PDF
- Export as HTML

## Design Principles
- Prioritize **clarity**, **calm**, and **speed**.
- Use **semantic HTML** and ensure accessibility.
- Always comment major architectural or UX decisions inline.
- Design as less as possible, try keeping it plain HTML whenever possible. I want to add the styles later