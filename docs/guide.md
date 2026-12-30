# Gomme guide

Gomme is a Chrome extension. It lets you edit, comment on and compare HTML documents right in the page: local `.html` files and web pages.

## Installation

1. Install Gomme from the [Chrome Web Store](https://chromewebstore.google.com/detail/dimkomcopbncfjlaheipedcbpejgfmek).
2. To edit files on your computer, turn on **Allow access to file URLs** on Gomme's page in Chrome. Chrome doesn't let an extension do this itself. If you click Gomme on a local file without it, the side panel shows you where. So do its settings.
3. Optional: pin Gomme to Chrome's toolbar.

Gomme needs Chrome 116 or later.

## Turn editing on

Click the Gomme icon, or press ⌥⇧G (Alt+Shift+G on Windows).

- A bar appears at the bottom right.
- The **Review panel** opens in Chrome's side panel. If you close it, Gomme remembers and keeps it closed next time. It still opens when the document has changes or comments to review.
- Opening the Review panel also turns editing on.
- To stop, click the icon again or press ⌥⇧G. The Review panel closes.

You can change the shortcut in Chrome's extension shortcuts.

## Edit

**Text.** Type directly in the page. Collapsed sections (`<details>`) open while you edit and return to their original state when saved.

**Images.**
- Paste (⌘V), drop a file, or press ⌘⇧U.
- On an empty line, a **+** appears in the margin: click it, then choose Image.
- Several images at once form a grid.
- Images are resized to 1600 px at most and converted to WebP.
- Click an image to select it. Its tools move it up or down, change the grid (1 to 4 columns), duplicate or delete it. You can also drag it.
- To add a caption, click under the image and type.

**Tables.** A small bar adds or removes rows and columns. Tab moves to the next cell, and adds a row at the end.

**Selection bar.** Select text and a small bar appears above it.
- By default: Comment, Ask AI, Search, Bold, Italic, Link, and More (⋯).
- More holds the rest: highlight, headings, underline, case, quotes, plain text, paste without formatting, remove spaces, delete.
- From the keyboard: ⌘⇧K opens it, ← → choose, ↵ confirms, Esc closes.
- A long press with no selection offers to add an image at that spot.

**Ask AI** opens your list of prompts, such as "Clarify this text". The assistant you choose (Claude, ChatGPT, Gemini, Le Chat, Perplexity or a custom address) opens in a new tab with the prompt and the selected text. Gemini doesn't accept text in its address: Gomme copies the request, and you paste it. The selected text then goes to that assistant's provider. On a client document, use a tool your company allows.

Everything can be undone with ⌘Z.

## Modes

The bar has two modes.

| Mode | What typing does | For |
|---|---|---|
| **Edit** | Changes the text directly | The author, or anyone editing |
| **Comment** | The text is locked. Select a passage, then Comment (or ⌘⌥M). With nothing selected, the **+** in the margin comments on the whole paragraph | Reviewers |

## Save

**Local files** are saved in place, a few seconds after each change and when you leave the tab. The dot next to the logo is amber when something changed and green when it is saved. ⌘S saves right away.

- **First time:** Gomme asks to save directly into the file. Chrome then asks for the document's folder, once.
- **File directly in Downloads, Desktop or Documents:** Chrome won't share those folders whole. Gomme links the file itself instead, and added images are embedded in the HTML. Put the document in a subfolder for the full behaviour.
- **File in OneDrive on Mac, an email attachment, or Windows AppData:** Chrome refuses to save there. ⌘S downloads a copy. To save in place, work on a copy stored elsewhere.
- **Conflicts:** if the file changed on disk since you opened it, Gomme asks before saving.
- **Someone else editing:** Gomme writes a small hidden lock file next to the document. The bar shows who else is editing. It depends on file sync, so treat it as a signal, not a protection.

**Web pages** are never changed on the site. Your edits disappear when the page reloads. ⌘S downloads a copy with your images included. The site's scripts are removed, and its styles and images still load from the site.

## Review together

**Versions.** Gomme keeps the text of the document at each Review copy export, under your name. The first time you edit a document, its current state becomes the original version. Only text is kept, plus a short fingerprint for images. A file keeps its last 10 versions.

**Changes.** When you turn editing on and the document has changes, they show in the page: removed words struck through, added words highlighted.
- The page is read-only while changes are shown. Click in the text to go back to editing. **Show changes**, in the Review panel, shows them again. Esc hides them.
- By default, changes are compared to your own last version: you see what others changed since you sent it. You can switch to the file's last version.
- In the Review panel: **Accept** a change, **Restore** the earlier text, or **Accept all**.

**Comments.** Reply (⌘↵ to send), resolve or reopen, delete. Resolved comments are hidden by default. Clicking a commented passage opens its comment.

**Your name.** Gomme never asks for it. By default you sign with a European city picked for you once, which says nothing about you. To use your name, click the city at the top of the Review panel or in the settings. A new name applies to new comments and versions only.

**Everything stays in the file.** Versions and comments are stored in a data block inside the HTML.

## Export

**Export HTML** offers two files. Each is a single `.html`: images are stored inside it (base64), so there's no folder to send along.

- **Review copy:** `report - 2026-12-23 14.32 - to review.html`. It keeps the changes and comments. Without Gomme it stays readable: a banner at the top, a number after each commented passage, the comments listed at the end, and a **Show changes** box, ticked by default. Pure CSS, no script.
- **Clean copy** (⌘⇧S): `report - 2026-12-23 14.32 - to share.html`. No changes, no comments. Ready for email or chat.

On a web page, both files are named after the page title. Their styles and images still load from the site.

### How a review goes

```mermaid
flowchart LR
    A["📩 A sloppy<br/>report arrives"] --> B["✏️ You fix it"]
    B --> C["📤 Send a<br/>Review copy"]
    C --> D["💬 They edit<br/>or comment"]
    D --> E["✅ Accept<br/>or restore"]
    E --> F["✨ Clean copy.<br/>Draft forgotten."]
    E -.->|another round| C
```

One pen at a time. Everyone else comments.

## Complex web pages

When you turn editing on, Gomme warns you about pages where direct editing may fail or be lost: known web apps with their own editor, pages driven by a JavaScript framework, very heavy pages, many isolated components or frames, or pages that change on their own. The warning doesn't block anything.

Chrome's own pages, the Chrome Web Store and PDFs are protected: Gomme can't run there.

## Settings

Right-click the Gomme icon, then **Gomme settings**, or click the gear at the right of the bar. ⌘/ opens the shortcuts directly.

- **General:** local file access, language, theme, interface size, sounds.
- **Selection bar:** reorder actions, move them into More, turn them off. Choose the search engine and the AI assistant, and write your prompts.
- **Author:** your name.
- **Shortcuts:** the full list.

Settings, your name and your ID follow your Chrome account.

## Languages

Gomme speaks the 24 official languages of the European Union: Bulgarian, Croatian, Czech, Danish, Dutch, English, Estonian, Finnish, French, German, Greek, Hungarian, Irish, Italian, Latvian, Lithuanian, Maltese, Polish, Portuguese, Romanian, Slovak, Slovenian, Spanish and Swedish.

- **Default:** Chrome's language, if Gomme has it. Otherwise English.
- **Change it:** in the settings, under **General**, or with the language button in the Review panel. Open pages switch at their next reload.
- **Chrome's own words:** labels quoted from Chrome, such as "Allow access to file URLs", match Chrome in your language. Chrome has no Irish or Maltese version: these labels stay in English there, and so do macOS labels in languages macOS doesn't offer.

## Shortcuts

| Keys | Action |
|---|---|
| ⌥⇧G | Turn editing on or off |
| ⌘S | Save now (otherwise automatic) |
| ⌘⇧S | Export the clean copy |
| ⌘Z · ⌘⇧Z | Undo · redo |
| ⌘⌥M | Comment on the selection |
| ⌘B · ⌘I · ⌘U | Bold · italic · underline |
| ⌘K | Link on the selection |
| ⌘⌥2 · 3 · 4 · 0 | Heading 2 · 3 · 4 · paragraph |
| ⌘⇧V | Paste without formatting |
| ⌘⇧U | Insert an image at the cursor |
| ⌥↑ · ⌥↓ | Move the selected image up · down |
| ⌥← · ⌥→ | Move an image within its grid |
| Tab · ⇧Tab | Next · previous table cell |
| ⌘⇧K | Selection bar from the keyboard |

On Windows, use Ctrl instead of ⌘ and Alt instead of ⌥.

## Known limits

- **Updating Gomme with documents open:** the old version stays in the page until you click the icon again. Unsaved changes are kept.
- **Deleted images** stay in the `img/` folder next to the document.
- **Changes shown:** comparison covers text. Bold and links in a changed block are hidden while changes are shown, and come back after. **Restore** brings back the text without its formatting. A changed image is flagged but can't be restored.
- **Tables:** changes are flagged cell by cell, without word-level marks or restore.
- **Who changed what:** a change belongs to a version, not to a person. If two people edited between two exports, their changes appear together.
- **Folder access** may be asked again after a page reload: one click on Allow.
- **Sentence case** puts every word after the first in lowercase, names included. In German, it lowercases nouns too.

## Contribute

Contributions are welcome: bug reports, ideas, fixes.

- **Report a bug or suggest a feature:** open an issue on [GitHub](https://github.com/guillaumechabot/Gomme/issues). Say what you did, what you expected, and your Chrome version.
- **Run from source:**
  1. Clone the repository.
  2. Open `chrome://extensions` and turn on **Developer mode**.
  3. Click **Load unpacked** and choose the repository folder.
  4. After a change, click the reload button on Gomme's card, then reload the page.
- **Send a change:** open a pull request with a short description of what it changes and how you tested it. Keep the interface text short and plain.
- **Interface text:** write it in French in the code, inside `t('…')` (or `tn()` for a count). Then:
  1. Run `node tools/i18n/extract.js` to update the list of texts.
  2. Add the English to `locales/en.json`.
  3. Run `node tools/i18n/check.js` to see what each language is missing.
  4. Translate the missing texts as described in [tools/i18n/TRADUIRE.md](../tools/i18n/TRADUIRE.md).
  5. Run `node tools/i18n/layout-test.js` and check `tools/i18n/report/index.html` for cut or overflowing text.

## Credits

Icons by [Remix Icon](https://remixicon.com).

Editing in Gomme was inspired by [PopClip](https://www.popclip.app/) for Mac.

Found after Gomme went online, with a nice approach: [Noteback](https://chromewebstore.google.com/detail/noteback/bgmcjepifnlgenbjlplaeapllkamcejc).

Gomme is released under the [MIT license](../LICENSE).
