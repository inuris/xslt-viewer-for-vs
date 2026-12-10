/**
 * Edit Image dialog HTML (tabbed Crop & Resize / Opacity & Color / Base64) for XSLT Preview.
 */

/**
 * HTML for the Edit Image dialog (Upload / Save as / Base64 textarea + Resize, Opacity slider, Hue/Saturation/Brightness).
 * The Base64 textarea shows the current image's data URI on open; overwriting it (or uploading a file)
 * sets the new image to apply. Controls edit the original image when no upload/paste is provided;
 * otherwise they apply to the new image.
 * @param nonce Optional value to force webview reload when opening for a different image (e.g. Date.now()).
 */
export function getEditImagePanelHtml(nonce?: number): string {
    return `<!DOCTYPE html>
<html lang="en">
<!-- ${nonce ?? ''} -->
<head>
    <meta charset="UTF-8">
    <style>
        body { margin: 16px; font-family: var(--vscode-font-family); background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); font-size: 13px; }
        .section { margin-bottom: 16px; }
        .section-title { font-weight: 600; margin-bottom: 8px; }
        .row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
        label { min-width: 90px; }
        input[type="number"] { width: 80px; padding: 4px 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; }
        input[type="checkbox"] { margin-right: 6px; }
        input[type="range"] { flex: 1; min-width: 120px; accent-color: var(--vscode-button-background); }
        .slider-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        .slider-row label { min-width: 90px; }
        .slider-val { width: 42px; text-align: right; font-variant-numeric: tabular-nums; color: var(--vscode-descriptionForeground); }
        textarea { width: 100%; min-height: 80px; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box; font-family: inherit; resize: vertical; }
        .btn { padding: 6px 14px; border-radius: 4px; cursor: pointer; font-size: 13px; border: 1px solid transparent; }
        .btn-primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
        .btn-primary:hover { background: var(--vscode-button-hoverBackground); }
        .btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
        .btn-secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
        .btn-delete { background: transparent; color: var(--vscode-errorForeground); border: 1px solid var(--vscode-input-border); }
        .btn-delete:hover { background: var(--vscode-input-background); }
        .actions { margin-top: 16px; display: flex; justify-content: flex-end; align-items: center; gap: 8px; flex-wrap: wrap; }
        .actions-spacer { flex: 1; min-width: 8px; }
        .dims-info { margin: 8px 0; font-size: 12px; color: var(--vscode-descriptionForeground); }
        .hidden { display: none !important; }
        .tabs { display: flex; gap: 6px; margin-bottom: 14px; flex-wrap: wrap; }
        .tab-btn { display: flex; align-items: center; gap: 6px; background: var(--vscode-input-background); border: 1px solid var(--vscode-input-border); border-radius: 6px; padding: 6px 12px; cursor: pointer; color: var(--vscode-descriptionForeground); font-size: 13px; }
        .tab-btn:hover { background: var(--vscode-toolbar-hoverBackground); }
        .tab-btn.active { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border-color: var(--vscode-button-background); font-weight: 600; }
        .adjust-preview-wrap {
            width: 260px; height: 180px; border: 1px solid var(--vscode-input-border); border-radius: 4px;
            background-image: linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%);
            background-size: 16px 16px; background-position: 0 0, 0 8px, 8px -8px, -8px 0px; background-color: #444;
            display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .adjust-preview-wrap img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .crop-wrap { position: relative; width: 260px; height: 180px; overflow: hidden; background: #1e1e1e; border: 1px solid var(--vscode-input-border); border-radius: 4px; user-select: none; }
        .crop-wrap canvas { position: absolute; top: 0; left: 0; }
        .crop-rect { position: absolute; box-sizing: border-box; border: 1px dashed #fff; box-shadow: 0 0 0 9999px rgba(0,0,0,0.55); cursor: move; }
        .crop-handle { position: absolute; width: 10px; height: 10px; background: #fff; border: 1px solid #333; box-sizing: border-box; }
        .crop-handle[data-h="nw"] { top: -5px; left: -5px; cursor: nwse-resize; }
        .crop-handle[data-h="n"] { top: -5px; left: 50%; margin-left: -5px; cursor: ns-resize; }
        .crop-handle[data-h="ne"] { top: -5px; right: -5px; cursor: nesw-resize; }
        .crop-handle[data-h="e"] { top: 50%; right: -5px; margin-top: -5px; cursor: ew-resize; }
        .crop-handle[data-h="se"] { bottom: -5px; right: -5px; cursor: nwse-resize; }
        .crop-handle[data-h="s"] { bottom: -5px; left: 50%; margin-left: -5px; cursor: ns-resize; }
        .crop-handle[data-h="sw"] { bottom: -5px; left: -5px; cursor: nesw-resize; }
        .crop-handle[data-h="w"] { top: 50%; left: -5px; margin-top: -5px; cursor: ew-resize; }
    </style>
</head>
<body>
    <div class="section">
        <div class="section-title">Edit image</div>
        <div class="dims-info" id="target-line-info">Line: —</div>
        <div class="row">
            <button type="button" class="btn btn-secondary" id="btn-upload">Replace...</button>
            <button type="button" class="btn btn-primary" id="btn-save">Save as...</button>
        </div>
    </div>

    <div class="tabs">
        <button type="button" class="tab-btn active" id="tab-btn-crop" data-tab="crop">✂️ Crop &amp; Resize</button>
        <button type="button" class="tab-btn" id="tab-btn-advanced" data-tab="advanced">🎨 Opacity &amp; Color</button>
        <button type="button" class="tab-btn" id="tab-btn-base64" data-tab="base64">📋 Base64</button>
    </div>

    <div id="panel-crop" class="tab-panel">
        <div id="crop-section" class="section hidden">
            <div class="section-title">Crop</div>
            <div class="crop-wrap" id="crop-wrap">
                <canvas id="crop-canvas" width="260" height="180"></canvas>
                <div class="crop-rect" id="crop-rect">
                    <div class="crop-handle" data-h="nw"></div>
                    <div class="crop-handle" data-h="n"></div>
                    <div class="crop-handle" data-h="ne"></div>
                    <div class="crop-handle" data-h="e"></div>
                    <div class="crop-handle" data-h="se"></div>
                    <div class="crop-handle" data-h="s"></div>
                    <div class="crop-handle" data-h="sw"></div>
                    <div class="crop-handle" data-h="w"></div>
                </div>
            </div>
            <div class="row" style="margin-top:8px">
                <button type="button" class="btn btn-secondary" id="btn-crop-reset">Reset crop</button>
                <span class="dims-info" id="crop-info" style="margin:0">Crop: full image</span>
            </div>
        </div>
        <div id="resize-section" class="section hidden">
            <div class="section-title">Resize</div>
            <div class="row">
                <label for="width-px">Width (px):</label>
                <input type="number" id="width-px" min="1" />
                <span>×</span>
                <label for="height-px">Height (px):</label>
                <input type="number" id="height-px" min="1" />
            </div>
            <div class="row">
                <input type="checkbox" id="maintain-ratio" checked />
                <label for="maintain-ratio">Maintain aspect ratio</label>
            </div>
        </div>
    </div>

    <div id="panel-advanced" class="tab-panel hidden">
        <div id="adjust-section" class="section hidden">
            <div class="section-title">Preview</div>
            <div class="adjust-preview-wrap">
                <img id="adjust-preview" alt="" />
            </div>
            <div class="slider-row" style="margin-top:12px">
                <label for="opacity-slider">Opacity</label>
                <input type="range" id="opacity-slider" min="0" max="100" value="100" />
                <span class="slider-val" id="opacity-val">100</span>
            </div>
            <div class="section-title" style="margin-top:12px">Hue / Saturation / Brightness</div>
            <div class="slider-row">
                <label for="hue-slider">Hue</label>
                <input type="range" id="hue-slider" min="-180" max="180" value="0" />
                <span class="slider-val" id="hue-val">0</span>
            </div>
            <div class="slider-row">
                <label for="sat-slider">Saturation</label>
                <input type="range" id="sat-slider" min="-100" max="100" value="0" />
                <span class="slider-val" id="sat-val">0</span>
            </div>
            <div class="slider-row">
                <label for="bri-slider">Brightness</label>
                <input type="range" id="bri-slider" min="-100" max="100" value="0" />
                <span class="slider-val" id="bri-val">0</span>
            </div>
        </div>
    </div>

    <div id="panel-base64" class="tab-panel hidden">
        <div class="section">
            <label for="paste-base64">Base64 image string (paste to replace):</label>
            <textarea id="paste-base64" placeholder="Paste data:image/...;base64,... or raw base64"></textarea>
        </div>
    </div>

    <div id="summary-section" class="hidden">
        <div class="dims-info" id="dims-info">Original: — | New: —</div>
    </div>
    <div class="actions">
        <button type="button" class="btn btn-delete" id="btn-delete">Delete image</button>
        <span class="actions-spacer" aria-hidden="true"></span>
        <button type="button" class="btn btn-secondary" id="btn-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-insert">Replace</button>
    </div>
    <script>
        const vscode = acquireVsCodeApi();
        let state = { range: null, currentDataUri: null, newDataUri: null, origW: 0, origH: 0, ratio: 1, originalImageW: 0, originalImageH: 0,
            cropSourceImg: null, crop: null, cropScale: 1, cropDrawW: 0, cropDrawH: 0, cropOffsetX: 0, cropOffsetY: 0 };
        let livePreviewTimer = null;
        let cropDrag = null;

        window.addEventListener('message', function(e) {
            const msg = e.data;
            if (msg.command === 'init') {
                state.range = msg.range;
                state.currentDataUri = msg.currentImageDataUri || null;
                const line = (state.range && typeof state.range.startLine === 'number') ? (state.range.startLine + 1) : null;
                document.getElementById('target-line-info').textContent = line ? ('Line: ' + line) : 'Line: —';
                document.getElementById('paste-base64').value = state.currentDataUri || '';
                if (state.currentDataUri) loadOldImageAndFillDims(state.currentDataUri);
            }
            if (msg.command === 'editImageFileData') {
                document.getElementById('paste-base64').value = msg.dataUri;
                setNewImageOnly(msg.dataUri);
            }
        });
        vscode.postMessage({ command: 'editImageReady' });

        function unhideEditControls() {
            document.getElementById('resize-section').classList.remove('hidden');
            document.getElementById('adjust-section').classList.remove('hidden');
            document.getElementById('summary-section').classList.remove('hidden');
            updateAdjustPreview(getActiveSourceUri());
        }

        function parseImageInput(val) {
            if (!val || !val.trim()) return null;
            val = val.trim();
            if (val.indexOf('data:') === 0) return val;
            return 'data:image/png;base64,' + val.replace(/^data:[^;]+;base64,/, '');
        }

        function dataUriToParts(dataUri) {
            const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUri || '');
            return m ? { mime: m[1], base64: m[2] } : { mime: 'image/png', base64: '' };
        }

        function clamp(n, min, max) {
            return Math.max(min, Math.min(max, n));
        }

        function getSliderValue(id, min, max, fallback) {
            const n = parseInt(document.getElementById(id).value, 10);
            return Number.isFinite(n) ? clamp(n, min, max) : fallback;
        }

        function getAdjustments() {
            return {
                hue: getSliderValue('hue-slider', -180, 180, 0),
                sat: getSliderValue('sat-slider', -100, 100, 0),
                bri: getSliderValue('bri-slider', -100, 100, 0),
            };
        }

        /** Active image to edit: uploaded/pasted if present, otherwise the original. */
        function getActiveSourceUri() {
            return state.newDataUri || state.currentDataUri;
        }

        function rgbToHsl(r, g, b) {
            r /= 255; g /= 255; b /= 255;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            let h = 0;
            let s = 0;
            const l = (max + min) / 2;
            if (max !== min) {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                else if (max === g) h = ((b - r) / d + 2) / 6;
                else h = ((r - g) / d + 4) / 6;
            }
            return [h, s, l];
        }

        function hue2rgb(p, q, t) {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        }

        function hslToRgb(h, s, l) {
            let r, g, b;
            if (s === 0) {
                r = g = b = l;
            } else {
                const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
                const p = 2 * l - q;
                r = hue2rgb(p, q, h + 1 / 3);
                g = hue2rgb(p, q, h);
                b = hue2rgb(p, q, h - 1 / 3);
            }
            return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
        }

        function applyHsbToImageData(imageData, hue, sat, bri) {
            if (hue === 0 && sat === 0 && bri === 0) return;
            const data = imageData.data;
            for (let i = 0; i < data.length; i += 4) {
                if (data[i + 3] === 0) continue;
                let hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
                let h = hsl[0] + (hue / 360);
                h = h - Math.floor(h);
                let s = clamp(hsl[1] + (sat / 100), 0, 1);
                let l = clamp(hsl[2] + (bri / 100), 0, 1);
                const rgb = hslToRgb(h, s, l);
                data[i] = rgb[0];
                data[i + 1] = rgb[1];
                data[i + 2] = rgb[2];
            }
        }

        function buildPreviewDataUri(onDone) {
            const sourceUri = getActiveSourceUri();
            if (!sourceUri) return;
            const w = parseInt(document.getElementById('width-px').value, 10) || 0;
            const h = parseInt(document.getElementById('height-px').value, 10) || 0;
            const opacityPct = getSliderValue('opacity-slider', 0, 100, 100);
            const opacity = opacityPct / 100;
            const adj = getAdjustments();
            const isCropped = !!(state.crop && state.originalImageW > 0 && state.originalImageH > 0 &&
                (Math.round(state.crop.x) !== 0 || Math.round(state.crop.y) !== 0 ||
                 Math.round(state.crop.w) !== state.originalImageW || Math.round(state.crop.h) !== state.originalImageH));
            const needsProcess =
                (state.originalImageW > 0 && state.originalImageH > 0 && w > 0 && h > 0 &&
                    (w !== state.originalImageW || h !== state.originalImageH || opacityPct !== 100 ||
                     adj.hue !== 0 || adj.sat !== 0 || adj.bri !== 0 || isCropped));
            if (needsProcess) {
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                const img = new Image();
                img.onload = function() {
                    if (!ctx) return;
                    ctx.clearRect(0, 0, w, h);
                    ctx.globalAlpha = 1;
                    const sx = isCropped ? state.crop.x : 0;
                    const sy = isCropped ? state.crop.y : 0;
                    const sw = isCropped ? state.crop.w : state.originalImageW;
                    const sh = isCropped ? state.crop.h : state.originalImageH;
                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
                    if (adj.hue !== 0 || adj.sat !== 0 || adj.bri !== 0) {
                        const imageData = ctx.getImageData(0, 0, w, h);
                        applyHsbToImageData(imageData, adj.hue, adj.sat, adj.bri);
                        ctx.putImageData(imageData, 0, 0);
                    }
                    if (opacityPct !== 100) {
                        const tmp = document.createElement('canvas');
                        tmp.width = w;
                        tmp.height = h;
                        const tctx = tmp.getContext('2d');
                        if (tctx) {
                            tctx.clearRect(0, 0, w, h);
                            tctx.globalAlpha = opacity;
                            tctx.drawImage(canvas, 0, 0);
                            onDone(tmp.toDataURL('image/png'));
                            return;
                        }
                    }
                    onDone(canvas.toDataURL('image/png'));
                };
                img.src = sourceUri;
                return;
            }
            onDone(sourceUri);
        }

        function updateAdjustPreview(dataUri) {
            const el = document.getElementById('adjust-preview');
            if (el && dataUri) el.src = dataUri;
        }

        function scheduleLivePreview() {
            if (!state.currentDataUri || !getActiveSourceUri()) return;
            if (livePreviewTimer) {
                clearTimeout(livePreviewTimer);
            }
            livePreviewTimer = setTimeout(function() {
                buildPreviewDataUri(function(dataUri) {
                    updateAdjustPreview(dataUri);
                    vscode.postMessage({
                        command: 'editImagePreview',
                        oldDataUri: state.currentDataUri,
                        dataUri: dataUri,
                    });
                });
            }, 120);
        }

        // Load the original image that currently exists in the document.
        // Enables Resize / Opacity / HSB as an edit of the original (no upload required).
        function loadOldImageAndFillDims(dataUri) {
            const img = new Image();
            img.onload = function() {
                state.origW = img.naturalWidth;
                state.origH = img.naturalHeight;
                // Until a new image is uploaded/pasted, edits apply to the original source.
                if (!state.newDataUri) {
                    state.originalImageW = state.origW;
                    state.originalImageH = state.origH;
                    state.ratio = state.origH ? (state.origW / state.origH) : 1;
                    state.cropSourceImg = img;
                    initCropForActiveSource();
                }
                unhideEditControls();
                document.getElementById('width-px').value = state.origW;
                document.getElementById('height-px').value = state.origH;
                updateDimsInfo();
            };
            img.onerror = function() { state.origW = 0; state.origH = 0; updateDimsInfo(); };
            img.src = dataUri;
        }

        // Load the NEW image (upload / pasted) and initialize the width/height boxes.
        function setNewImageOnly(dataUri) {
            state.newDataUri = dataUri;
            unhideEditControls();
            const img = new Image();
            img.onload = function() {
                state.originalImageW = img.naturalWidth;
                state.originalImageH = img.naturalHeight;
                state.ratio = state.originalImageW / state.originalImageH;
                state.cropSourceImg = img;
                initCropForActiveSource();

                let targetW = state.originalImageW;
                let targetH = state.originalImageH;

                // If we know the original image size and maintain-ratio is on,
                // fit the NEW image into the ORIGINAL bounding box without oversizing.
                // Exception: 1×1 is a placeholder — ignore its size and use the new image's natural size.
                const isPlaceholder = state.origW === 1 && state.origH === 1;
                if (!isPlaceholder && state.origW > 0 && state.origH > 0 && document.getElementById('maintain-ratio').checked) {
                    const scaleW = state.origW / state.originalImageW;
                    const scaleH = state.origH / state.originalImageH;
                    const scale = Math.min(scaleW, scaleH, 1); // never upscale beyond 100%
                    targetW = Math.round(state.originalImageW * scale);
                    targetH = Math.round(state.originalImageH * scale);
                }

                document.getElementById('width-px').value = targetW;
                document.getElementById('height-px').value = targetH;
                updateDimsInfo();
                scheduleLivePreview();
            };
            img.onerror = function() { state.originalImageW = 0; state.originalImageH = 0; updateDimsInfo(); };
            img.src = dataUri;
        }

        function updateDimsInfo() {
            const w = parseInt(document.getElementById('width-px').value, 10) || 0;
            const h = parseInt(document.getElementById('height-px').value, 10) || 0;
            const opacity = getSliderValue('opacity-slider', 0, 100, 100);
            const adj = getAdjustments();
            document.getElementById('opacity-val').textContent = String(opacity);
            document.getElementById('hue-val').textContent = String(adj.hue);
            document.getElementById('sat-val').textContent = String(adj.sat);
            document.getElementById('bri-val').textContent = String(adj.bri);
            const origStr = (state.origW && state.origH) ? (state.origW + '×' + state.origH) : '—';
            const srcLabel = state.newDataUri ? 'New' : 'Edit';
            document.getElementById('dims-info').textContent =
                'Original: ' + origStr + ' | ' + srcLabel + ': ' + w + '×' + h +
                ' | Opacity: ' + opacity + '%' +
                ' | H:' + adj.hue + ' S:' + adj.sat + ' B:' + adj.bri;
        }

        function updateHeightFromWidth() {
            const w = parseInt(document.getElementById('width-px').value, 10) || 0;
            if (!state.ratio || w <= 0) return;
            const h = Math.max(1, Math.round(w / state.ratio));
            document.getElementById('height-px').value = h;
        }

        function updateWidthFromHeight() {
            const h = parseInt(document.getElementById('height-px').value, 10) || 0;
            if (!state.ratio || h <= 0) return;
            const w = Math.max(1, Math.round(h * state.ratio));
            document.getElementById('width-px').value = w;
        }

        // ---- Crop (Photoshop-style edge/corner drag on a mini preview canvas) ----

        function initCropForActiveSource() {
            const img = state.cropSourceImg;
            if (!img || !state.originalImageW || !state.originalImageH) return;
            const canvas = document.getElementById('crop-canvas');
            const cw = canvas.width;
            const ch = canvas.height;
            const scale = Math.min(cw / state.originalImageW, ch / state.originalImageH);
            state.cropScale = scale;
            state.cropDrawW = state.originalImageW * scale;
            state.cropDrawH = state.originalImageH * scale;
            state.cropOffsetX = (cw - state.cropDrawW) / 2;
            state.cropOffsetY = (ch - state.cropDrawH) / 2;
            state.crop = { x: 0, y: 0, w: state.originalImageW, h: state.originalImageH };
            document.getElementById('crop-section').classList.remove('hidden');
            renderCropCanvas();
            positionCropRectEl();
            updateCropInfo();
        }

        function renderCropCanvas() {
            const canvas = document.getElementById('crop-canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = '#1e1e1e';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            if (state.cropSourceImg) {
                ctx.drawImage(state.cropSourceImg, state.cropOffsetX, state.cropOffsetY, state.cropDrawW, state.cropDrawH);
            }
        }

        function positionCropRectEl() {
            const el = document.getElementById('crop-rect');
            const c = state.crop;
            if (!c) return;
            el.style.left = (state.cropOffsetX + c.x * state.cropScale) + 'px';
            el.style.top = (state.cropOffsetY + c.y * state.cropScale) + 'px';
            el.style.width = (c.w * state.cropScale) + 'px';
            el.style.height = (c.h * state.cropScale) + 'px';
        }

        function updateCropInfo() {
            const c = state.crop;
            const full = c && Math.round(c.x) === 0 && Math.round(c.y) === 0 &&
                Math.round(c.w) === state.originalImageW && Math.round(c.h) === state.originalImageH;
            document.getElementById('crop-info').textContent = (!c || full)
                ? 'Crop: full image'
                : ('Crop: ' + Math.round(c.w) + '×' + Math.round(c.h) + ' @ ' + Math.round(c.x) + ',' + Math.round(c.y));
        }

        function wrapPointFromEvent(e) {
            const wrap = document.getElementById('crop-wrap');
            const rect = wrap.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }

        function clampCrop(c) {
            const x = clamp(c.x, 0, Math.max(0, state.originalImageW - 10));
            const y = clamp(c.y, 0, Math.max(0, state.originalImageH - 10));
            const w = clamp(c.w, 10, state.originalImageW - x);
            const h = clamp(c.h, 10, state.originalImageH - y);
            return { x: x, y: y, w: w, h: h };
        }

        function onCropDragMove(e) {
            if (!cropDrag) return;
            const p = wrapPointFromEvent(e);
            const dxNat = (p.x - cropDrag.startPx.x) / state.cropScale;
            const dyNat = (p.y - cropDrag.startPx.y) / state.cropScale;
            const s = cropDrag.startCrop;
            const c = { x: s.x, y: s.y, w: s.w, h: s.h };

            if (cropDrag.mode === 'move') {
                c.x = clamp(s.x + dxNat, 0, state.originalImageW - s.w);
                c.y = clamp(s.y + dyNat, 0, state.originalImageH - s.h);
            } else {
                const h = cropDrag.handle;
                if (h === 'w' || h === 'nw' || h === 'sw') { c.x = s.x + dxNat; c.w = s.w - dxNat; }
                if (h === 'e' || h === 'ne' || h === 'se') { c.w = s.w + dxNat; }
                if (h === 'n' || h === 'nw' || h === 'ne') { c.y = s.y + dyNat; c.h = s.h - dyNat; }
                if (h === 's' || h === 'sw' || h === 'se') { c.h = s.h + dyNat; }
            }
            state.crop = clampCrop(c);
            positionCropRectEl();
            updateCropInfo();
        }

        function onCropDragEnd() {
            cropDrag = null;
            document.removeEventListener('mousemove', onCropDragMove);
            document.removeEventListener('mouseup', onCropDragEnd);
            if (!state.crop) return;
            document.getElementById('width-px').value = Math.round(state.crop.w);
            document.getElementById('height-px').value = Math.round(state.crop.h);
            state.ratio = state.crop.h ? (state.crop.w / state.crop.h) : 1;
            updateDimsInfo();
            scheduleLivePreview();
        }

        document.getElementById('crop-rect').addEventListener('mousedown', function(e) {
            if (e.button !== 0 || !state.crop) return;
            const handle = e.target.getAttribute('data-h');
            e.preventDefault();
            e.stopPropagation();
            cropDrag = {
                mode: handle ? 'resize' : 'move',
                handle: handle,
                startPx: wrapPointFromEvent(e),
                startCrop: { x: state.crop.x, y: state.crop.y, w: state.crop.w, h: state.crop.h },
            };
            document.addEventListener('mousemove', onCropDragMove);
            document.addEventListener('mouseup', onCropDragEnd);
        });

        document.getElementById('btn-crop-reset').onclick = function() {
            if (!state.originalImageW || !state.originalImageH) return;
            state.crop = { x: 0, y: 0, w: state.originalImageW, h: state.originalImageH };
            positionCropRectEl();
            updateCropInfo();
            document.getElementById('width-px').value = state.originalImageW;
            document.getElementById('height-px').value = state.originalImageH;
            state.ratio = state.originalImageW / state.originalImageH;
            updateDimsInfo();
            scheduleLivePreview();
        };

        function switchTab(name) {
            ['crop', 'advanced', 'base64'].forEach(function(t) {
                document.getElementById('tab-btn-' + t).classList.toggle('active', t === name);
                document.getElementById('panel-' + t).classList.toggle('hidden', t !== name);
            });
        }
        document.getElementById('tab-btn-crop').onclick = function() { switchTab('crop'); };
        document.getElementById('tab-btn-advanced').onclick = function() { switchTab('advanced'); };
        document.getElementById('tab-btn-base64').onclick = function() { switchTab('base64'); };

        document.getElementById('btn-upload').onclick = function() {
            vscode.postMessage({ command: 'editImagePickFile' });
        };

        document.getElementById('btn-save').onclick = function() {
            const parts = dataUriToParts(document.getElementById('paste-base64').value || getActiveSourceUri());
            vscode.postMessage({ command: 'editImageSave', base64: parts.base64, mime: parts.mime });
        };

        document.getElementById('paste-base64').oninput = function() {
            const dataUri = parseImageInput(this.value);
            if (dataUri) setNewImageOnly(dataUri);
        };

        document.getElementById('width-px').oninput = function() {
            if (document.getElementById('maintain-ratio').checked) {
                updateHeightFromWidth();
            }
            updateDimsInfo();
            scheduleLivePreview();
        };
        document.getElementById('height-px').oninput = function() {
            if (document.getElementById('maintain-ratio').checked) {
                updateWidthFromHeight();
            }
            updateDimsInfo();
            scheduleLivePreview();
        };
        function onAdjustSliderInput() {
            updateDimsInfo();
            scheduleLivePreview();
        }
        document.getElementById('opacity-slider').oninput = onAdjustSliderInput;
        document.getElementById('hue-slider').oninput = onAdjustSliderInput;
        document.getElementById('sat-slider').oninput = onAdjustSliderInput;
        document.getElementById('bri-slider').oninput = onAdjustSliderInput;
        document.getElementById('maintain-ratio').onchange = function() {
            if (this.checked) {
                // When turning ratio back on, snap the other dimension to match the current one.
                const w = parseInt(document.getElementById('width-px').value, 10) || 0;
                const h = parseInt(document.getElementById('height-px').value, 10) || 0;
                if (w > 0) {
                    updateHeightFromWidth();
                } else if (h > 0) {
                    updateWidthFromHeight();
                }
            }
            updateDimsInfo();
            scheduleLivePreview();
        };

        document.getElementById('btn-cancel').onclick = function() {
            vscode.postMessage({ command: 'editImagePreviewReset' });
            vscode.postMessage({ command: 'editImageCancel' });
        };

        document.getElementById('btn-delete').onclick = function() {
            if (!state.range) return;
            vscode.postMessage({ command: 'editImageDelete', range: state.range });
        };

        document.getElementById('btn-insert').onclick = function() {
            if (!state.range || !getActiveSourceUri()) return;
            buildPreviewDataUri(function(dataUri) {
                vscode.postMessage({ command: 'editImageApply', dataUri: dataUri, range: state.range });
            });
        };
    </script>
</body>
</html>`;
}
