# Calcify

**Calcify** is an independent, tactile desk calculator web application inspired by classic Swiss and German industrial instruments. Built with pure **HTML5**, **CSS3**, and **Vanilla JavaScript** — zero frameworks, zero dependencies.

---

## Design & Features

- **Field-Instrument Visual Identity**:
  - Matte warm limestone chassis (`#F7F5F0`) on a subtle dot-grid putty desk (`#E6E2DA`)
  - Recessed olive-graphite LCD screen (`#191C18`) with sage-ivory `IBM Plex Mono` digits and a working status LED indicator
  - Restrained palette using alabaster ivory, taupe utility keys, charcoal `AC`, olive-slate operators, and a single **Signal Vermilion** (`#DC4A2D`) equals bar
  - Custom geometric **Calcify** SVG mark and matching favicon
- **Custom Keypad Layout**:
  - Recessed slim utility strip (`AC`, `DEL`, `+/−`, `%`) separated from the primary digits to reduce mis-taps
  - Balanced 4-column numeric & operator matrix with bottom row `0`, `.`, `+`, and accent `=`
  - Physical keycap bevel travel on click and keyboard press
- **Full Calculator Engine**:
  - Addition (`+`), subtraction (`−`), multiplication (`×`), division (`÷`), chained operations, and repeated `=` evaluation
  - Smart percentage (`200 + 10% = 220`, `50% = 0.5`), decimal protection, `+/−` toggle, `AC`, and `DEL`
  - Floating-point precision normalization (e.g., `0.1 + 0.2 = 0.3`)
  - Division-by-zero error handling with subtle shake feedback and LED status shift
  - Adaptive font sizing for long numbers and keyboard copy (`Ctrl+C` / `Cmd+C`)
- **History Panel**:
  - Persistent calculation history stored in `localStorage` (also reads legacy `modern-simple-calculator.history.v1` entries)
  - Click the **History** button in the header to open or close the panel (side panel on desktop, slide-up sheet on mobile)
  - Shows each calculation's expression and result; click any item to reuse its result, remove individual entries, or click **Clear History**
  - Close anytime via the `×` button, the **History** button, backdrop click (mobile), or `Esc`

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `0` – `9` | Enter digits |
| `.` or `,` | Decimal point |
| `+`, `-`, `*`, `/` | Arithmetic operators |
| `%` | Percentage |
| `Enter` or `=` | Calculate result |
| `Backspace` | Delete last digit (`DEL`) |
| `Esc`, `Delete`, or `C` | Clear all (`AC`) |
| `N` or `F9` | Toggle positive / negative (`+/−`) |
| `Ctrl+C` / `Cmd+C` | Copy current display value |

---

## Project Structure

```text
modern-simple-calculator/
├── index.html   # Semantic HTML5 markup, custom SVG logo, CF-01 keypad layout
├── style.css    # Warm stone, graphite LCD, vermilion accents & responsive styles
├── script.js    # Calculator engine, keyboard bindings & paper-tape storage
└── README.md    # Documentation
```

---

## How to Run Locally

No build step or package manager required:

1. Clone or download this repository:
   ```bash
   git clone https://github.com/<your-username>/modern-simple-calculator.git
   cd modern-simple-calculator
   ```
2. Open `index.html` in any modern browser.

*(Optional)* Serve locally:
```bash
python -m http.server 8000
```
and visit `http://localhost:8000`.

---

## Deploy to GitHub Pages

1. Push the project to a public GitHub repository named `modern-simple-calculator`.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, pick **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
4. Calcify will be live at `https://<your-username>.github.io/modern-simple-calculator/`.

---

## License

Open source under the [MIT License](https://opensource.org/licenses/MIT).
