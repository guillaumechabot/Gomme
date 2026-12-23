<p align="center">
  <img src="icons/256.png" width="112" alt="">
</p>

<h1 align="center">Gomme: comment and edit HTML docs</h1>

<p align="center">
  Built for passing HTML reports and prototypes around.<br>
  Mark up copy, add comments, and send back a single tracked file.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/dimkomcopbncfjlaheipedcbpejgfmek">Get for Chrome</a> ·
  <a href="docs/guide.md">Read the guide</a> ·
  <a href="https://guillaumechabot.github.io/gomme-privacy/">Privacy</a>
</p>

<p align="center">Free · No account · No server</p>

## Edit what you read. Right in the page.

Open an `.html` file or a web page, then click Gomme. The page becomes editable: text, images, tables.

Select text and a small bar appears. Comment, ask an AI, search, format or add a link.

<p align="center"><img src="docs/media/selection-bar.gif" width="640" alt="Selecting a sentence opens a bar with comment, AI, search, bold, italic, link and more."></p>

## See what changed. When you want to.

Edit freely. Gomme keeps the earlier versions of the text. Show the changes word by word, then accept or restore each one in the side panel.

Comment mode keeps the text safe. Reviewers select a passage and leave a note.

<p align="center"><img src="docs/media/edit-compare-comment.gif" width="640" alt="An edit shows the removed words struck through and the new words highlighted, then a comment is added in Comment mode."></p>

## One file to send.

**Export HTML** gives you two files:

- **Review copy** keeps the changes and comments. It opens in any browser, even without Gomme.
- **Clean copy** has no changes or comments, ready for email or chat.

`report - 2026-12-23 14.32 - to review.html`

<p align="center"><img src="docs/media/export.gif" width="640" alt="The Export HTML menu offers a file to review and a file to share."></p>

## How a review goes.

```mermaid
flowchart LR
    A["📩 A sloppy report<br/>lands in your inbox"] --> B["✏️ One person<br/>holds the pen<br/>in Edit mode"]
    B --> C["📤 Review copy<br/>one .html file"]
    C --> D["💬 Reviewers edit<br/>or comment"]
    D --> E["📥 Their Review copy<br/>comes back"]
    E --> F["✅ Accept or restore<br/>each change"]
    F --> G["✨ Clean copy<br/>ready to share"]
    F -.->|another round?| C
```

1. **A sloppy report lands in your inbox.** Typos, a broken table, one very long paragraph. It happens to the best of us.
2. **One person holds the pen.** In Edit mode, everything is fixable. Two pens on one file is how drama starts.
3. **They export a Review copy and send it.** One file. No account, no server, no "can you give me access?".
4. **Reviewers edit or comment, then export their own Review copy.** Strong opinions welcome. They are all tracked.
5. **Back with the author:** show the changes, accept or restore, then export a Clean copy. Nobody needs to know what paragraph three used to say.

## Your words stay yours.

Gomme has no server and no account. Text, comments and version history live inside the HTML file. Your settings follow your Chrome account.

Gomme reads a web page only after you click its icon. **Ask AI** opens the assistant you choose in a new tab, with the text you selected: that text then goes to the assistant's provider.

[Read about privacy](https://guillaumechabot.github.io/gomme-privacy/).

## Start in one click.

1. Install Gomme from the [Chrome Web Store](https://chromewebstore.google.com/detail/dimkomcopbncfjlaheipedcbpejgfmek).
2. For files on your computer, turn on **Allow access to file URLs**. Gomme shows you where.
3. Open an `.html` file or a web page. Click the Gomme icon, or press ⌘⇧E.

<p align="center"><img src="docs/media/file-access.gif" width="640" alt="Turning on Allow access to file URLs in Chrome's settings for Gomme."></p>

Local files and web pages work the same way. Only saving differs.

<p align="center"><img src="docs/media/start.gif" width="640" alt="Clicking the Gomme icon on a local file and on a web page."></p>

English · French

## Make it your own.

Choose the actions in the selection bar, and their order. Sign with your name, or keep the city Gomme picks for you.

<p align="center"><img src="docs/media/settings.gif" width="640" alt="Dragging an action into the selection bar, then typing a name."></p>

## Find what you need.

| I want to… | Start here |
|---|---|
| Install Gomme and allow file access | [Installation](docs/guide.md#installation) |
| Edit text, images and tables | [Edit](docs/guide.md#edit) |
| Understand saving | [Save](docs/guide.md#save) |
| Review with others | [Review together](docs/guide.md#review-together) |
| Export a file to send | [Export](docs/guide.md#export) |
| Change settings | [Settings](docs/guide.md#settings) |
| See every shortcut | [Shortcuts](docs/guide.md#shortcuts) |
| Know the limits | [Known limits](docs/guide.md#known-limits) |

Gomme needs Chrome 116 or later. Chrome's own pages, the Chrome Web Store and PDFs are protected: Gomme can't run there.

## Help make it better.

Contributions are welcome.

[Report a bug](https://github.com/guillaumechabot/Gomme/issues) · [Suggest a feature](https://github.com/guillaumechabot/Gomme/issues) · [Contribute](docs/guide.md#contribute) · [Write to me](mailto:guillaume@cha.bot)

[MIT license](LICENSE) · Guillaume Chabot
