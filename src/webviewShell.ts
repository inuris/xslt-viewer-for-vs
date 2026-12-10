/**
 * Preview panel shell HTML (toolbar, path bar, zoom, image sidebar, iframe host) for XSLT Preview.
 */

export function getWebviewShell(initialZoom: number = 100, initialLocked: boolean = false): string {
    const zoomOptions = [25, 50, 75, 100] as const;
    const safeZoom = zoomOptions.includes(initialZoom as any) ? initialZoom : 100;
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <style>
        body { margin: 0; padding: 0; display: flex; flex-direction: column; height: 100vh; overflow: hidden; font-family: var(--vscode-font-family); background-color: var(--vscode-editor-background); color: var(--vscode-editor-foreground); }
        
        #path-bar {
            height: 22px;
            min-height: 22px;
            background-color: var(--vscode-sideBar-background);
            border-bottom: 1px solid var(--vscode-widget-border);
            display: flex;
            align-items: center;
            padding: 0 10px;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            overflow: hidden;
        }
        #path-bar span {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        #path-bar {
            gap: 8px;
        }
        #path-text { flex: 0 1 auto; min-width: 0; max-width: 75%; }
        .path-bar-btn {
            flex-shrink: 0;
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: 1px solid var(--vscode-button-border);
            border-radius: 3px;
            padding: 2px 8px;
            font-size: 12px;
            cursor: pointer;
        }
        .path-bar-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
        }
        
        #toolbar {
            height: 36px;
            background-color: var(--vscode-editor-background);
            border-bottom: 1px solid var(--vscode-widget-border);
            display: flex;
            align-items: center;
            padding: 0 10px;
            gap: 10px;
            position: relative;
        }

        #format-btn-group {
            position: absolute;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            display: flex;
            gap: 4px;
        }
        .format-btn {
            font-weight: 700;
            width: 26px;
            justify-content: center;
        }
        #color-input {
            position: absolute;
            left: 30px;
            top: 100%;
            margin-top: 4px;
            width: 0;
            height: 0;
            opacity: 0;
            pointer-events: none;
            border: none;
            padding: 0;
        }

        .btn {
            background: none;
            border: 1px solid transparent;
            color: var(--vscode-foreground);
            padding: 4px 8px;
            cursor: pointer;
            border-radius: 3px;
            font-size: 13px;
            display: flex; align-items: center; gap: 5px;
        }
        .btn:hover { background-color: var(--vscode-toolbar-hoverBackground); }
        .btn:active { background-color: var(--vscode-toolbar-activeBackground); }
        .btn.locked {
            background-color: var(--vscode-inputOption-activeBackground);
            color: var(--vscode-inputOption-activeForeground, var(--vscode-foreground));
            border-color: var(--vscode-inputOption-activeBorder, transparent);
        }
        .btn.locked:hover { background-color: var(--vscode-inputOption-activeBackground); }
        .format-btn { border-color: var(--vscode-widget-border); }

        .toolbar-zoom {
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 3px;
            padding: 4px 8px;
            font-size: 13px;
            cursor: pointer;
            min-width: 72px;
        }
        .toolbar-zoom:focus { outline: 1px solid var(--vscode-focusBorder); }
        
        #main-container {
            flex: 1;
            display: flex;
            overflow: hidden;
            position: relative;
        }

        #content-wrapper {
            flex: 1;
            position: relative;
            background: white; 
        }

        iframe {
            width: 100%;
            height: 100%;
            border: none;
        }

        #sidebar {
            width: 190px;
            background-color: var(--vscode-sideBar-background);
            border-left: 1px solid var(--vscode-widget-border);
            display: flex;
            flex-direction: column;
            transition: width 0.2s, min-width 0.2s;
            overflow: hidden;
        }
        #sidebar.hidden { width: 0; min-width: 0; border: none; }

        .sidebar-header {
            padding: 8px;
            font-weight: bold;
            font-size: 12px;
            border-bottom: 1px solid var(--vscode-widget-border);
            display: flex; justify-content: space-between; align-items: center;
        }
        
        #image-list {
            flex: 1;
            overflow-y: auto;
            padding: 8px;
        }

        .image-item {
            background: var(--vscode-list-hoverBackground);
            border-radius: 4px;
            padding: 6px;
            margin-bottom: 6px;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .thumb {
            width: 36px; height: 36px;
            flex-shrink: 0;
            object-fit: contain;
            background: #eee;
            border: 1px solid #ccc;
            cursor: pointer;
        }
        .info { flex: 1; min-width: 0; max-width: 84px; font-size: 11px; }
        .info div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .actions { flex-shrink: 0; display: flex; align-items: center; }
        .icon-btn { font-size: 15px; line-height: 1; width: 26px; height: 26px; padding: 0; cursor: pointer; border: none; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border-radius: 4px; display: flex; align-items: center; justify-content: center; }
        .icon-btn:hover { background: var(--vscode-button-secondaryHoverBackground); }
    </style>
</head>
<body>
    <div id="path-bar" title="Preview source (relative path)">
        <span id="path-text">—</span>
        <button type="button" id="switch-file-btn" class="path-bar-btn" title="Switch to XSLT or XML" onclick="post('switchFile')">XSLT</button>
    </div>
    <div id="toolbar">
        <button type="button" id="html-btn" class="btn" title="Render to HTML and open it in your browser" onclick="post('exportPdf')">👁️ HTML</button>
        <button type="button" id="pdf-btn" class="btn" title="Render to HTML and open your browser's print dialog (pre-set to A4) — use Save as PDF to export" onclick="post('exportPdfPrint')">🖨️ PDF</button>
        <div style="flex:1"></div>
        <div id="format-btn-group">
            <button type="button" id="bold-btn" class="btn format-btn" title="Toggle bold on the active preview element" aria-pressed="false" onmousedown="event.preventDefault()" onclick="toggleBold()">B</button>
            <button type="button" id="color-btn" class="btn format-btn" title="Change text color of the active preview element" onmousedown="event.preventDefault()" onclick="openColorPicker()">A</button>
            <input type="color" id="color-input" tabindex="-1" />
        </div>
        <button type="button" id="lock-btn" class="btn${initialLocked ? ' locked' : ''}"
                title="Lock preview: keep showing the current XML+XSLT pair even when you open another XML file"
                aria-pressed="${initialLocked ? 'true' : 'false'}"
                onclick="toggleLock()">${initialLocked ? '🔒 Locked' : '🔓 Lock'}</button>
        <label for="zoom-select" style="display:flex;align-items:center;gap:6px;font-size:13px;">
            <select id="zoom-select" class="toolbar-zoom" aria-label="Zoom">
                <option value="25"${safeZoom === 25 ? ' selected' : ''}>25%</option>
                <option value="50"${safeZoom === 50 ? ' selected' : ''}>50%</option>
                <option value="75"${safeZoom === 75 ? ' selected' : ''}>75%</option>
                <option value="100"${safeZoom === 100 ? ' selected' : ''}>100%</option>
            </select>
        </label>
        <button class="btn" onclick="toggleSidebar()">🖼️ Images</button>
    </div>
    
    <div id="main-container">
        <div id="content-wrapper">
             <iframe id="preview-frame" sandbox="allow-scripts allow-same-origin"></iframe>
        </div>
        <div id="sidebar">
            <div class="sidebar-header">
                Embedded Images
                <span style="font-size:14px; font-weight:normal; cursor:pointer" onclick="toggleSidebar()">✕</span>
            </div>
            <div id="image-list">No images found.</div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const frame = document.getElementById('preview-frame');
        const imgList = document.getElementById('image-list');
        const sidebar = document.getElementById('sidebar');
        const zoomSelect = document.getElementById('zoom-select');
        const lockBtn = document.getElementById('lock-btn');
        const boldBtn = document.getElementById('bold-btn');
        const colorBtn = document.getElementById('color-btn');
        const colorInput = document.getElementById('color-input');
        let lastActiveColorHex = '#000000';
        let latestHtml = '';
        let previewLocked = ${initialLocked ? 'true' : 'false'};

        function updateLockBtn() {
            if (!lockBtn) return;
            lockBtn.textContent = previewLocked ? '🔒 Locked' : '🔓 Lock';
            lockBtn.classList.toggle('locked', previewLocked);
            lockBtn.setAttribute('aria-pressed', previewLocked ? 'true' : 'false');
        }

        function toggleLock() {
            previewLocked = !previewLocked;
            updateLockBtn();
            post('toggleLock', { locked: previewLocked });
        }

        function toggleBold() {
            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({ command: 'toggleBold' }, '*');
            }
        }

        function hexLuminance(hex) {
            var r = parseInt(hex.slice(1, 3), 16) / 255;
            var g = parseInt(hex.slice(3, 5), 16) / 255;
            var b = parseInt(hex.slice(5, 7), 16) / 255;
            return 0.299 * r + 0.587 * g + 0.114 * b;
        }

        function openColorPicker() {
            if (!colorInput) return;
            colorInput.value = lastActiveColorHex;
            colorInput.click();
        }
        if (colorInput) {
            // 'input' fires continuously while dragging inside the native picker's swatch/hue
            // area - just live-mutate the preview DOM (no source-file write, no reload) so
            // dragging feels responsive without hammering the extension. 'change' fires once,
            // when the color is finalized - that's the single point we persist to source.
            colorInput.addEventListener('input', function() {
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ command: 'previewColor', color: colorInput.value }, '*');
                }
            });
            colorInput.addEventListener('change', function() {
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ command: 'setColor', color: colorInput.value }, '*');
                }
            });
        }

        function applyZoom() {
            if (!frame || !zoomSelect) return;
            const pct = parseInt(zoomSelect.value, 10);
            const scale = pct / 100;
            try {
                const doc = frame.contentDocument;
                if (doc && doc.documentElement) {
                    doc.documentElement.style.zoom = scale.toString();
                }
            } catch (e) {}
        }
        if (zoomSelect) {
            zoomSelect.value = '${safeZoom}';
            zoomSelect.addEventListener('change', () => {
                applyZoom();
                const pct = parseInt(zoomSelect.value, 10);
                post('setPreviewZoom', { zoom: pct });
            });
        }
        if (frame) {
            frame.addEventListener('load', applyZoom);
        }

        window.addEventListener('message', event => {
            const msg = event.data;
            if (msg.command === 'update') {
               latestHtml = msg.html || '';
               frame.srcdoc = latestHtml;
               if (boldBtn) {
                   boldBtn.classList.remove('locked');
                   boldBtn.setAttribute('aria-pressed', 'false');
               }
               if (colorBtn) {
                   colorBtn.style.color = '';
                   colorBtn.style.backgroundColor = '';
               }
               renderImages(msg.images);
               applyZoom();
               const pathEl = document.getElementById('path-text');
               if (pathEl) pathEl.textContent = msg.relativePath || msg.filename || '—';
               const switchBtn = document.getElementById('switch-file-btn');
               if (switchBtn && msg.switchButtonLabel) switchBtn.textContent = msg.switchButtonLabel;
               var hl = msg.highlightLine;
               if (hl != null && hl > 0 && frame) {
                   frame.addEventListener('load', function highlightAfterPreviewLoad() {
                       if (frame.contentWindow) {
                           frame.contentWindow.postMessage(
                               { command: 'highlightSourceLine', line: hl },
                               '*'
                           );
                       }
                   }, { once: true });
               }
            }
            if (msg.command === 'setSwitchLabel' && msg.label) {
               const switchBtn = document.getElementById('switch-file-btn');
               if (switchBtn) switchBtn.textContent = msg.label;
            }
            if (msg.command === 'setPath' && msg.relativePath !== undefined) {
               const pathEl = document.getElementById('path-text');
               if (pathEl) pathEl.textContent = msg.relativePath;
            }
            if (msg.command === 'setLockState' && typeof msg.locked === 'boolean') {
               previewLocked = msg.locked;
               updateLockBtn();
            }
            if (msg.command === 'highlightPreviewLine' && frame && frame.contentWindow) {
               frame.contentWindow.postMessage(
                   { command: 'highlightSourceLine', line: msg.line },
                   '*'
               );
            }
                if (msg.command === 'previewReplaceImage' && latestHtml && msg.oldDataUri && msg.previewDataUri) {
                    frame.srcdoc = latestHtml.split(msg.oldDataUri).join(msg.previewDataUri);
                    applyZoom();
                }
                if (msg.command === 'previewResetImage' && latestHtml) {
                    frame.srcdoc = latestHtml;
                    applyZoom();
                }
        });
        
        window.addEventListener('message', event => {
            const cmd = event.data && event.data.command;
            if (cmd === 'jumpToCode' || cmd === 'showSetup' || cmd === 'editElementStyle') {
                vscode.postMessage(event.data);
            }
            if (cmd === 'activeStyleState') {
                if (boldBtn) {
                    boldBtn.classList.toggle('locked', !!event.data.bold);
                    boldBtn.setAttribute('aria-pressed', event.data.bold ? 'true' : 'false');
                }
                if (colorBtn && event.data.colorHex) {
                    lastActiveColorHex = event.data.colorHex;
                    colorBtn.style.color = event.data.colorHex;
                    colorBtn.style.backgroundColor = hexLuminance(event.data.colorHex) > 0.5 ? '#1e1e1e' : '#f3f3f3';
                }
            }
        });

        function post(cmd, data) {
            vscode.postMessage({ command: cmd, ...data });
        }

        function toggleSidebar() {
            sidebar.classList.toggle('hidden');
        }

        function renderImages(images) {
             if(!images || images.length === 0) {
                 imgList.innerHTML = '<div style="padding:10px; text-align:center; opacity:0.6; font-size:11px">No embedded images found in XML/XSLT.</div>';
                 return;
             }
             imgList.innerHTML = images.map((img, i) => \`
                <div class="image-item">
                    <img class="thumb" src="\${img.fullMatch}" onclick="jumpToImg(\${i})" title="Jump to Line \${img.line}" onload="var d=this.nextElementSibling.querySelector('.img-dimensions');if(d)d.textContent=this.naturalWidth+' × '+this.naturalHeight;">
                    <div class="info">
                        <div><strong>Line \${img.line}</strong></div>
                        <div>\${img.mime.split('/')[1]} - \${img.size}</div>
                        <div class="img-dimensions">—</div>
                    </div>
                    <div class="actions">
                        <button class="icon-btn" onclick="editImg(\${i})" title="Edit">✏️</button>
                    </div>
                </div>
             \`).join('');
             window.currentImages = images;
        }

        function jumpToImg(i) {
             const img = window.currentImages[i];
             post('jumpToImage', { range: img.range });
        }

        function editImg(i) {
             const img = window.currentImages[i];
             post('editImage', { range: img.range, base64: img.base64, mime: img.mime, fullMatch: img.fullMatch });
        }
    </script>
</body>
</html>`;
}
