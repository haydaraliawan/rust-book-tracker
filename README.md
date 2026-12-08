# Rust Book Progress Tracker

A small Chrome extension that tracks your reading progress in [The Rust Programming Language](https://doc.rust-lang.org/book/) book, similar to the progress tracking on W3Schools.

> Unofficial project. It is not affiliated with or endorsed by the Rust project. It only adds checkmarks on top of the live website and does not copy any of the book's content.

## Screenshot

![Sidebar with checkmarks and progress bar in the Rust theme](screenshots/sidebar.png)

*Checked-off chapters and the overall progress bar in the book's sidebar (shown in the Rust theme).*

## Features

- A circle next to each chapter in the sidebar turns into a filled checkmark when the page is read.
- Pages are marked automatically when you scroll to the bottom after spending at least 4 seconds on them.
- Click any circle in the sidebar, or the button in the bottom-right corner of a page, to mark or unmark it manually.
- A progress bar at the top of the sidebar shows how many pages you have finished, for example `4 / 111 pages (4%)`.
- Matches the book's themes: Light, Rust, Coal, Navy and Ayu. Colors update immediately when you switch themes with the paint-brush menu.
- The toolbar popup shows overall progress, a button to jump to the next unread page, and a reset button.
- Progress is stored in your browser only (`chrome.storage.local`). Nothing is sent anywhere.

## Installation

The extension is not on the Chrome Web Store, so you install it manually. It takes about a minute.

1. **Download the code.** On this page click the green **Code** button, then **Download ZIP**, and unzip it. (Or run `git clone <this-repo-url>`.)
2. **Keep the folder somewhere permanent.** Chrome reads the extension from this folder, so do not delete or move it afterwards.
3. Open Chrome and go to `chrome://extensions`.
4. Turn on **Developer mode** using the switch in the top-right corner.
5. Click **Load unpacked**.
6. Select the folder that contains `manifest.json`.
7. Open <https://doc.rust-lang.org/book/> and start reading. You should see circles in the sidebar and a progress bar at its top.

Optional: click the puzzle-piece icon in Chrome's toolbar and pin **Rust Book Progress Tracker** to keep the popup within reach.

Chromium-based browsers such as Edge, Brave, and Opera work the same way, using their own extensions page.

## Updating

Download the latest version, replace the old folder's contents, then go to `chrome://extensions` and click the refresh icon on the extension card.

## How it works

- `content.js` runs on `doc.rust-lang.org/book/*`. In the sidebar it adds the checkmarks and progress bar. On each page it watches your scrolling and saves the page as read once you reach the bottom. It also reads the book's current theme and sets a `data-rbt-theme` attribute so the colors can follow it.
- `content.css` styles the checkmarks, progress bar, and button, with a color set for each of the five themes.
- `popup.html` and `popup.js` make up the toolbar popup.
- Read pages are saved by URL path in `chrome.storage.local`.

## Limitations

- Works only on `https://doc.rust-lang.org/book/`, not on offline copies or other mirrors.
- Progress does not sync between devices or browsers.
- Clearing the extension's data, or removing the extension, erases your progress.
- If the Rust Book website changes its layout, the sidebar markers may need an update.

## Contributing

Issues and pull requests are welcome.

## License

MIT. Add a `LICENSE` file to the repo if you want this to apply.