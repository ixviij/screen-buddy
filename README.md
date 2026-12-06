# Screen Buddy

A browser extension that puts a cute cat companion on the pages you visit. Built with Chrome Extension Manifest V3.

## Features

- A cat sits in the corner of every page you browse
- Idle breathing animation and periodic blinking
- Drag the cat anywhere on the screen; it shows a "carried" pose while being moved
- Click (pet) the cat for a small reaction
- Toggle the cat on/off from the extension popup
- Rendered inside a shadow DOM so page styles are never affected

## Installation (Chrome, unpacked)

1. Clone or download this repository
2. Open `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select this folder
5. Browse to any page and click the extension icon, then press the button to show the cat

## Project Structure

```
screen-buddy/
  manifest.json     Extension manifest (MV3): content script, popup, web-accessible assets
  content.js        Injected into pages; creates and animates the cat inside a shadow DOM
  popup.html        Popup UI markup
  popup.js          Sends the toggle message from the popup to the content script
  popup.css         Styles for the popup only (not injected into pages)
  assets/
    cat-sit.png     Idle / sitting pose
    cat-blink.png   Blinking pose
    cat-carried.png Pose shown while the cat is being dragged
```

## How It Works

- `manifest.json` registers `content.js` as a content script on all URLs. No CSS is injected into pages.
- `content.js` attaches a host element to the document and builds the cat (image + styles + animations) inside its shadow root, keeping everything isolated from the host page.
- The popup (`popup.js`) sends a `toggleCat` message via `chrome.tabs.sendMessage`; the content script shows or hides the cat.
- Animations are driven by three PNG frames: sitting, blinking, and carried. Blinking runs on a timer; the carried frame swaps in during drag.

## Browser Support

Currently tested on Chrome (Manifest V3). Firefox support is planned.

## Roadmap

- More characters and interactions
- Per-site enable/disable
- Position and size settings
