# Changelog

All notable changes to this extension will be documented in this file.

## Unreleased

### Fixed
- **Preview**: Large previews with Vietnamese or other non-ASCII text no longer show broken characters.

### Changed
- **Publishing**: New versions are published to the VS Code Marketplace and Open VSX automatically.
- **Extension package**: Repository-only files are no longer included in the installed extension.

## 2.3.0

### Changed
- **Preview**: Hover box groups are now separated by a plain line, without section titles.

## 2.2.47

### Changed
- **Preview**: Hover box is now split into Block and Text sections, shows the real text space inside padding and border, adds line height, and shows characters per line as a range like "22 ~ 27 chars".

## 2.2.46

### Added
- **Preview**: Hover box now shows letter spacing and roughly how many characters fit on one line, for normal text and for capitals.

## 2.2.45

### Changed
- **Preview**: The Edit Image and Setup tabs now have their own icons, matching the preview tab.

## 2.2.44

### Changed
- **Preview**: The preview tab name now shows the XSLT file name, e.g. "XSLT Preview [m1001.xslt]".

## 2.2.43

### Changed
- **Preview**: The XSLT Preview tab now has its own two-tone preview icon.

## 2.2.42

### Fixed
- **Setup**: When the saved Python path no longer exists, XSLT Viewer now falls back to the Python on your PATH and tells you, instead of saying Python is missing.
- **Setup**: The lxml install command now installs into the same Python that XSLT Viewer uses.

## 2.2.41

### Fixed
- **Setup**: Quick setup now finds Python 3 when only "python3" or "py" is installed, instead of saying Python is missing.
- **Setup**: Quick setup no longer reports Python 2 as Python 3.
- **Setup**: Saving a custom Python path now re-checks right away, and the check no longer hangs if Python stops responding.

## 2.2.40

### Changed
- **Preview**: Hover box now shows color, font, background, padding, margin and border like Chrome's Inspect.

## 2.2.39

### Added
- **Snippets**: Added "Reset STT by TChat" snippet.

## 2.2.38

### Changed
- **Preview**: Renamed the "Export PDF" toolbar button to "HTML" (👁️) — it always rendered to HTML and opened it in your browser, never an actual PDF, so the label now matches the behavior.

### Added
- **Preview**: New "PDF" (🖨️) button next to it — renders the same HTML and opens it in your browser with the print dialog triggered automatically, defaulting the page size to A4 (unless the XSLT output already sets its own `@page` rule). Use the dialog's own "Save as PDF" to get a file; this keeps the existing browser-print workflow's margin/size controls while giving a one-click way to test PDF output.

## 2.2.37

### Fixed
- **Preview**: Fixed the preview panel losing its Lock state and going blank when it lost and regained UI visibility (e.g. switching to another XML file) — VS Code discards a webview's JS/DOM state on hide by default. `retainContextWhenHidden` is now set on the panel so the Lock toggle and rendered preview survive.

## 2.2.36

### Fixed
- **Formatter**: Fixed the CSS formatter dropping the character immediately after any backslash-escape inside a string (e.g. `content: "\2713";` became `content: "\213";`), caused by a double index-advance when copying the escaped character. Escapes like Unicode content codes (`\2713`), escaped quotes, and escaped backslashes now round-trip unchanged.

## 2.2.35

### Added
- **Preview**: New Bold (B) and Text Color (A) buttons in the preview toolbar, centered next to the Lock/Zoom controls. They act on whichever element you last clicked in the preview: B toggles `font-weight:700` inline; A opens a native color picker (preset to the element's current color) and writes the chosen color to the element's inline style. Both persist to the XSLT source the same way the existing width/height edge-drag resize does, and both reflect the active element's current state (A's own letter shows the element's current text color, with a contrasting backdrop so it stays legible in any theme).
- **Edit Image dialog**: Reorganized into tabs — "Crop & Resize" (Upload/Save as, Crop, Resize; open by default, matching the most common edit flow), "Opacity & Color" (Opacity/Hue/Saturation/Brightness, with a live-updating preview thumbnail), and "Base64" (paste-to-replace field, split out since it's rarely used).

### Fixed
- **Preview**: Fixed a rare race where two style edits (width/height edge-drag or the new Bold toggle) landing close together could both read the document before either committed, causing the second edit to apply against stale offsets and corrupt the tag. Edits are now serialized.

## 2.2.34

### Changed
- **Preview**: Merged the image list's separate Export and Replace buttons into a single Edit dialog. Upload and Save-as sit side by side, and the Base64 field is pre-filled with the current image's data URI — overwrite it (or upload a file) to replace the image, or use Save as to export whatever's in the field.
- **Preview**: Image list cards are more compact — the Edit action is now an icon-only button, and the card layout no longer leaves dead space between the info column and the action.

### Fixed
- **Formatter**: Fixed embedded `@font-face` `data:` URIs (e.g. `data:application/font-woff;charset=utf-8;base64,...`) getting corrupted by the CSS formatter, which split the `url(...)` across lines at the semicolons in the MIME type. The data-URI guard now matches any `data:` URI, not just `data:image`.

## 2.2.33

### Added
- **Preview**: Added a Lock toggle (left of the Zoom dropdown) — when on, opening a different XML file no longer auto-switches the preview away from the current XML+XSLT pair.
- **Preview**: Hover tooltip now shows a CSS-style selector (e.g. `td.input-name`, `span#header`) above the element's dimensions.
- **Preview**: Click an element to activate it, then drag its left/right border to resize width or its top/bottom border to resize height (Photoshop-style), with a live px label while dragging. Dragging to 0 removes the width/height styling instead of pinning it to `0px`.

## 2.2.32

### Added
- **Snippets**: Added "Convert Number to Vietnamese Words" snippet (reads a number as Vietnamese currency text, e.g. `numberToVietnamese`).

## 2.2.31

### Fixed
- **Preview**: Fixed a bug where the click-to-jump line instrumentation could corrupt XML comments containing a `<word` sequence (e.g. `<!-- ... <myVar ... -->`), silently breaking the XSLT's element nesting and causing misleading errors like "element template only allowed as child of stylesheet". Instrumentation now skips comments/CDATA sections entirely.
- **Transformation errors**: Python transform script now reports precise line/column diagnostics for XML/XSLT syntax and compile errors instead of a bare libxslt message.

## 2.2.30

### Fixed
- **Formatter**: Preserve one leading/trailing space in inline text nodes (e.g. `<i>(VAT rate) </i>0%`) so mixed HTML/XSLT content does not lose intentional word spacing.

## 2.2.29

### Changed
- **Replace Image**: Rename section to **Resize**; Opacity is now a 0–100% slider on its own row.
- **Replace Image**: Resize / Opacity / Hue / Saturation / Brightness edit the **original** image when nothing is uploaded or pasted; once a new image is provided, the same controls apply to that image.

## 2.2.28

### Added
- **Replace Image**: Hue / Saturation / Brightness sliders (Photoshop-style ranges) with live preview and baked-in Replace output.

## 2.2.27

### Changed
- **Snippets**: Updated built-in XSLT snippets.

## 2.2.26

### Changed
- **Snippets**: Updated built-in XSLT snippets.

## 2.2.25

### Changed
- **Snippets**: Updated "Update STT by TChat" snippet to hide STT for `TChat = 4` and support `Remark` display fallback.

## 2.2.24

### Changed
- **Snippets**: Updated "Convert Number to Vietnamese Words" snippet to support negative values.

## 2.2.23

### Fixed
- **Snippets**: Fixed missing closing `</xsl:choose>` tag in "Add Signature Block" snippet.

## 2.2.22

### Changed
- **Snippets**: Updated "Convert Number to Vietnamese Words" snippet with improved formatting and added call example.

## 2.2.21

### Changed
- **Snippets**: Renamed "Number to Vietnamese" snippet label to "Convert Number to Vietnamese Words" for clarity.

## 2.2.20

### Fixed
- Minor bugs fixed.

## 2.2.19

### Fixed
- **Formatter**: Restrict whitespace trimming/collapsing to ASCII whitespace only, preserving non-ASCII invisible spaces used in source files.

## 2.2.18

### Fixed
- **Formatter**: Keep opening-tag attributes on one line and compact XML comments by trimming line breaks/multi-space into single-line `<!-- ... -->` output.

## 2.2.17

### Fixed
- Minor bugs fixed.

## 2.2.16

### Fixed
- **Formatter**: Normalize text-node line breaks/tabs to single spaces so literal text in XSLT does not get split into unintended wrapped lines after formatting.

## 2.2.15

### Fixed
- Minor bugs fixed.

## 2.2.14

### Fixed
- Minor bugs fixed.

## 2.2.13

### Changed
- **Replace image**: Added a target line indicator in the Replace dialog to show which embedded image is currently being edited.

## 2.2.12

### Changed
- **Replace image**: Added an Opacity (%) control (default 100) to live preview and apply opacity-adjusted base64 output on Replace.

## 2.2.11

### Changed
- **Replace image**: Added live temporary preview while picking/resizing a replacement image; Cancel (or close) restores the old preview image, and Replace commits the change.

## 2.2.10

### Fixed
- Minor bugs fixed.

## 2.2.9

### Fixed
- Minor bugs fixed.

## 2.2.8

### Fixed
- **Search result reveal**: Prevent losing focus to Search results when "Reveal in Explorer" is used; extension no longer steals focus from other views.

## 2.2.7

### Fixed
- **Replace image**: Skip old-image size suggestion when the existing image is 1×1 (placeholder); the new image's natural size is suggested instead.

## 2.2.6

### Added
- **Snippets**: Add more snippets

## 2.2.5

### Added
- **Snippets**: Add more snippets

## 2.2.4

### Changed
- **XSLT auto-select**: When only one XSLT file exists in the current folder, it is selected automatically without showing a pick list.
- **Context menu label**: Renamed from `XSLT: Preview Transformation` to `XSLT: Preview`.

## 2.2.1

### Added
- **Preview ↔ XSLT sync**: While the XSLT editor is active, the preview highlights output element(s) whose `data-source-line` matches the cursor line (reverse of click-to-jump). Toggle with setting `xslt-viewer.highlightPreviewOnXsltCursor` (default: on).

### Changed
- **Preview highlight color**: Cursor-sync outline uses purple (`#AB47BC`) instead of blue so it stays visible on invoices that use blue styling.
- **Preview line fallback**: When the cursor is on inner XSLT text lines (for example `xsl:value-of`) that do not map directly to an output node, preview highlight now falls back to the nearest previous mapped line (closest parent output tag).

## 2.1.4

### Added
- **Replace Image panel**: **Delete image** button (red label) removes the embedded data URI at the selected range (replaces with an empty string).

### Fixed
- **Snippets**: Fixed packaged snippet path issues by moving built-in snippets to `resources/snippets/` and updating loading logic so the command works reliably in the VSIX.
- **Formatter**: Prevented formatting from corrupting embedded Base64/data-URI images (including inside CSS and commented blocks) while keeping CSS formatting working.

