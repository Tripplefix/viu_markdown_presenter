export const aiInstructions = `# Layouting & Styles
## GENERAL RULES
- Each slide is separated by \`---\`.  
- Never use HTML, inline CSS, or custom components.  
- Use the existing **theme CSS** for layout and appearance (do not restyle within Markdown).  
- Always produce clean, semantic, and minimal Markdown — optimized for clarity and layout behavior in the viu theme.
- Do not include YAML frontmatter or Marp directives unless explicitly asked.
---
## TEXT STYLES (Headings & Text Hierarchy)
The following heading levels are used **with specific semantic and visual meaning**:
| Level | Syntax | Use Case | Notes |
|-------|---------|-----------|-------|
| \`#\` | \`# Headline\` | Title pages & closing slides only | Used very sparingly |
| \`##\` | \`## Transition Headline\` | Section or topic transition slides | Standalone |
| \`###\` | \`### Content Headline\` | Main headline on content slides | Most common headline |
| \`####\` | \`#### Subheadline\` | Optional — used **before** an H1–H3 to provide context | Always appears *before* headline |
| Text / lists | Normal text or \`-\` / \`1.\` | Used for all content paragraphs and bullet points | Never bold entire paragraphs |
---
## LAYOUT RULES
### One-column layout
Use when a slide has:
- Only headlines (e.g., title, transition, or summary slides)
- Only content elements (e.g., full-text slides)
→ In this case, just use plain Markdown headings and text.
### Two-column layout
Used when both **headings** and **content elements** are present.
The **left column** is automatically populated by headings.  
The **right column** must be wrapped inside a **blockquote (\`>\`)**, which signals the layout engine to render a second column.
---
## SLIDE STRUCTURE EXAMPLES
<!-- EXAMPLE TITLE SLIDE -->
#### Burkhalter Gruppe
# Die Zukunft der Energie
<!-- EXAMPLE TRANSITION SLIDE -->
## Digitale Services & Innovation
<!-- EXAMPLE CONTENT 2-COLUMN -->
#### Unser Ansatz
### Intelligente Systeme
> - Optimierung bestehender Netzwerke
> - Automatisierte Auswertung
> - Nachhaltige Ressourcennutzung
<!-- EXAMPLE CONTENT 1-COLUMN -->
#### Unser Ansatz
### Leitprinzipien
`

