/**
 * Script injected into the rendered preview iframe (click-to-jump, hover tooltip, edge-drag resize, Bold/Color).
 */

/**
 * Wrap preview HTML with click-to-jump script (data-source-line → postMessage).
 */
export function wrapForIframe(content: string): string {
    const script = `
    <script>
        (function() {
            var hlStyle = document.createElement('style');
            hlStyle.textContent = '.xslt-preview-line-highlight{outline:3px solid #AB47BC!important;box-shadow:0 0 0 2px rgba(171,71,188,0.45);z-index:2;position:relative;}' +
                '.xslt-edge-handle{position:fixed;z-index:99998;display:none;background:transparent;}' +
                '.xslt-edge-handle.horiz{cursor:ew-resize;}' +
                '.xslt-edge-handle.vert{cursor:ns-resize;}' +
                '.xslt-edge-handle:hover,.xslt-edge-handle.dragging{background:rgba(171,71,188,0.45);}' +
                '#xslt-drag-label{position:fixed;z-index:100001;display:none;padding:2px 6px;background:rgba(0,0,0,0.85);color:#fff;font:600 11px sans-serif;border-radius:3px;pointer-events:none;white-space:nowrap;}';
            if (document.head) document.head.appendChild(hlStyle);
            var previewLineHighlighted = [];

            var activeEditEl = null;   // the exact element the edge handles are anchored to
            var activeEditLine = null; // its data-source-line (maps 1:1 to the XSLT source tag)
            // A click already activates the exact clicked element synchronously (see the
            // document click handler below). The extension still echoes back a
            // 'highlightSourceLine' message once the editor cursor move round-trips — ignore
            // that echo so it can't re-derive (and possibly clobber onto a parent sharing the
            // same source line) what the click already pinned precisely.
            var lastClickLine = null;
            var lastClickAt = 0;
            // A completed edge-drag ends in a native mouseup that (since the pointer has
            // usually moved off the handle) synthesizes a 'click' on whatever's underneath —
            // often the outer body/table, which has no data-source-line. Left unswallowed,
            // that stray click fell into the document click handler's "else" branch and
            // deactivated the just-edited element. Suppress exactly one click after a drag.
            var justDragged = false;

            function parsePx(v) {
                if (!v) return null;
                var m = String(v).trim().match(/^(-?\\d+(?:\\.\\d+)?)px$/);
                return m ? parseFloat(m[1]) : null;
            }

            /** Whether the given element is currently bold (inline style wins; falls back to computed style). */
            function computeBold(el) {
                if (!el) return false;
                var inline = el.style.fontWeight;
                if (inline) return inline === '700' || inline === 'bold';
                var fw = window.getComputedStyle(el).fontWeight;
                return fw === 'bold' || parseInt(fw, 10) >= 600;
            }

            /** Text color of the given element (inline style wins; falls back to computed style), as an rgb()/rgba() string. */
            function computeColor(el) {
                if (!el) return null;
                return el.style.color || window.getComputedStyle(el).color;
            }

            function rgbStringToHex(rgbStr) {
                var m = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/.exec(rgbStr || '');
                if (!m) return '#000000';
                function h(n) { var s = parseInt(n, 10).toString(16); return s.length === 1 ? '0' + s : s; }
                return '#' + h(m[1]) + h(m[2]) + h(m[3]);
            }

            function postFormatState() {
                window.parent.postMessage({
                    command: 'activeStyleState',
                    bold: computeBold(activeEditEl),
                    colorHex: activeEditEl ? rgbStringToHex(computeColor(activeEditEl)) : null,
                }, '*');
            }

            /** Commit path for the edge-drag handles. 0 (or less) removes the declaration instead of writing "0px". */
            function commitStyleValue(prop, line, px) {
                if (line == null) return;
                if (px <= 0) {
                    if (activeEditEl) activeEditEl.style.removeProperty(prop);
                    window.parent.postMessage({ command: 'editElementStyle', line: line, prop: prop, value: '' }, '*');
                } else {
                    var value = px + 'px';
                    if (activeEditEl) activeEditEl.style[prop] = value;
                    window.parent.postMessage({ command: 'editElementStyle', line: line, prop: prop, value: value }, '*');
                }
            }

            // ── Edge-drag handles (Photoshop-style): drag the active element's left/right
            // border to resize width, top/bottom border to resize height. ─────────────────
            var HANDLE_SIZE = 6;
            var dragLabel = document.createElement('div');
            dragLabel.id = 'xslt-drag-label';
            document.body.appendChild(dragLabel);

            function makeHandle(edge, orientation) {
                var h = document.createElement('div');
                h.className = 'xslt-edge-handle ' + orientation;
                h.addEventListener('mousedown', function(e) { startEdgeDrag(edge, e); });
                h.addEventListener('click', function(e) { e.stopPropagation(); });
                document.body.appendChild(h);
                return h;
            }
            var handleLeft = makeHandle('left', 'horiz');
            var handleRight = makeHandle('right', 'horiz');
            var handleTop = makeHandle('top', 'vert');
            var handleBottom = makeHandle('bottom', 'vert');
            var edgeHandles = [handleLeft, handleRight, handleTop, handleBottom];

            function positionEdgeHandles() {
                if (!activeEditEl) { hideEdgeHandles(); return; }
                var r = activeEditEl.getBoundingClientRect();
                var half = HANDLE_SIZE / 2;
                handleLeft.style.left = (r.left - half) + 'px';
                handleLeft.style.top = r.top + 'px';
                handleLeft.style.width = HANDLE_SIZE + 'px';
                handleLeft.style.height = r.height + 'px';

                handleRight.style.left = (r.right - half) + 'px';
                handleRight.style.top = r.top + 'px';
                handleRight.style.width = HANDLE_SIZE + 'px';
                handleRight.style.height = r.height + 'px';

                handleTop.style.left = r.left + 'px';
                handleTop.style.top = (r.top - half) + 'px';
                handleTop.style.width = r.width + 'px';
                handleTop.style.height = HANDLE_SIZE + 'px';

                handleBottom.style.left = r.left + 'px';
                handleBottom.style.top = (r.bottom - half) + 'px';
                handleBottom.style.width = r.width + 'px';
                handleBottom.style.height = HANDLE_SIZE + 'px';

                edgeHandles.forEach(function(h) { h.style.display = 'block'; });
            }
            function hideEdgeHandles() {
                edgeHandles.forEach(function(h) { h.style.display = 'none'; h.classList.remove('dragging'); });
            }

            var dragState = null; // { handle, prop, sign, startCoord, startPx, line }

            function startEdgeDrag(edge, e) {
                if (!activeEditEl || activeEditLine == null) return;
                if (e.button !== undefined && e.button !== 0) return; // left mouse button only
                e.preventDefault();
                e.stopPropagation();
                var prop = (edge === 'left' || edge === 'right') ? 'width' : 'height';
                var sign = (edge === 'right' || edge === 'bottom') ? 1 : -1;
                var current = activeEditEl.style[prop];
                var startPx = parsePx(current);
                if (startPx == null) {
                    var r = activeEditEl.getBoundingClientRect();
                    startPx = prop === 'width' ? r.width : r.height;
                }
                var handle = edge === 'left' ? handleLeft : edge === 'right' ? handleRight : edge === 'top' ? handleTop : handleBottom;
                handle.classList.add('dragging');
                dragState = {
                    handle: handle,
                    prop: prop,
                    sign: sign,
                    startCoord: prop === 'width' ? e.clientX : e.clientY,
                    startPx: startPx,
                    line: activeEditLine,
                };
                document.body.style.cursor = prop === 'width' ? 'ew-resize' : 'ns-resize';
                document.addEventListener('mousemove', onEdgeDragMove);
                document.addEventListener('mouseup', onEdgeDragEnd);
            }

            function computeDragPx(e) {
                var coord = dragState.prop === 'width' ? e.clientX : e.clientY;
                var delta = (coord - dragState.startCoord) * dragState.sign;
                return Math.max(0, Math.round(dragState.startPx + delta));
            }

            function onEdgeDragMove(e) {
                if (!dragState || !activeEditEl) return;
                var newPx = computeDragPx(e);
                activeEditEl.style[dragState.prop] = newPx + 'px';
                positionEdgeHandles();
                dragLabel.textContent = (dragState.prop === 'width' ? 'W: ' : 'H: ') + newPx + 'px';
                dragLabel.style.left = (e.clientX + 14) + 'px';
                dragLabel.style.top = (e.clientY + 14) + 'px';
                dragLabel.style.display = 'block';
            }

            function onEdgeDragEnd(e) {
                if (!dragState) return;
                var newPx = computeDragPx(e);
                var prop = dragState.prop;
                var line = dragState.line;
                var handle = dragState.handle;
                endDrag();
                commitStyleValue(prop, line, newPx);
                if (handle) handle.classList.remove('dragging');
                justDragged = true; // swallow the click this mouseup is about to synthesize
                positionEdgeHandles();
            }

            function endDrag() {
                dragState = null;
                document.body.style.cursor = '';
                dragLabel.style.display = 'none';
                document.removeEventListener('mousemove', onEdgeDragMove);
                document.removeEventListener('mouseup', onEdgeDragEnd);
            }

            // Scroll/resize must only REPOSITION the handles, never hide them.
            document.addEventListener('scroll', function() { positionEdgeHandles(); }, true);
            window.addEventListener('resize', function() { positionEdgeHandles(); });
            // ─────────────────────────────────────────────────────────────────────

            function clearPreviewLineHighlight() {
                previewLineHighlighted.forEach(function(el) {
                    el.classList.remove('xslt-preview-line-highlight');
                });
                previewLineHighlighted = [];
                hideEdgeHandles();
                activeEditEl = null;
                activeEditLine = null;
                postFormatState();
            }

            /** Shared activation: apply the purple highlight + anchor the edge-drag handles to els[0]. */
            function activateElements(els, anchorLine) {
                clearPreviewLineHighlight();
                if (!els || !els.length) return;
                for (var i = 0; i < els.length; i++) {
                    els[i].classList.add('xslt-preview-line-highlight');
                    previewLineHighlighted.push(els[i]);
                }
                activeEditEl = els[0];
                activeEditLine = anchorLine;
                positionEdgeHandles();
                postFormatState();
            }

            function highlightPreviewForSourceLine(lineNum) {
                if (!lineNum || lineNum < 1) { clearPreviewLineHighlight(); return; }
                var els = [];
                var fallbackLine = lineNum;
                // If current cursor line has no mapped output node (e.g. xsl:value-of text line),
                // walk upward to the nearest previous mapped source line (closest parent output tag).
                while (fallbackLine >= 1) {
                    var sel = '[data-source-line="' + String(fallbackLine) + '"]';
                    els = document.querySelectorAll(sel);
                    if (els.length) break;
                    fallbackLine--;
                }
                if (!els.length) { clearPreviewLineHighlight(); return; }
                // Edge-drag handles anchor to the first matched element, keyed by the actual
                // matched source line (fallbackLine), which is what maps 1:1 back to the tag
                // in the XSLT source that styleEdit.ts will locate and patch.
                activateElements(els, fallbackLine);
                try {
                    els[0].scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
                } catch (err) {}
            }
            window.addEventListener('message', function(e) {
                var d = e.data;
                if (d && d.command === 'toggleBold') {
                    if (!activeEditEl || activeEditLine == null) return;
                    var isBold = computeBold(activeEditEl);
                    var newVal = isBold ? '' : '700';
                    if (newVal) activeEditEl.style.fontWeight = newVal;
                    else activeEditEl.style.removeProperty('font-weight');
                    window.parent.postMessage({ command: 'editElementStyle', line: activeEditLine, prop: 'font-weight', value: newVal }, '*');
                    postFormatState();
                    return;
                }
                if (d && d.command === 'previewColor') {
                    // Live-only: mutate the DOM + button swatch for instant feedback while
                    // dragging in the native picker, but don't touch the source file or
                    // trigger a reload - see setColor for the actual commit.
                    if (!activeEditEl || !d.color) return;
                    activeEditEl.style.color = d.color;
                    postFormatState();
                    return;
                }
                if (d && d.command === 'setColor') {
                    if (!activeEditEl || activeEditLine == null || !d.color) return;
                    activeEditEl.style.color = d.color;
                    window.parent.postMessage({ command: 'editElementStyle', line: activeEditLine, prop: 'color', value: d.color }, '*');
                    postFormatState();
                    return;
                }
                if (d && d.command === 'highlightSourceLine') {
                    if (d.line == null || d.line === '') {
                        clearPreviewLineHighlight();
                        return;
                    }
                    var n = parseInt(d.line, 10);
                    if (isNaN(n)) {
                        clearPreviewLineHighlight();
                        return;
                    }
                    if (lastClickLine !== null && String(n) === String(lastClickLine) && (Date.now() - lastClickAt) < 1000) {
                        return; // echo of our own click-driven activation; already precise, don't re-derive
                    }
                    highlightPreviewForSourceLine(n);
                }
            });
            var hoveredEl = null, hoveredParent = null;
            var tip = document.createElement('div');
            tip.id = 'xslt-dimensions-tooltip';
            tip.style.cssText = 'position:fixed;z-index:99999;padding:8px 10px;background:#fff;color:#303942;font-size:12px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.5;border-radius:4px;pointer-events:none;min-width:200px;max-width:320px;box-shadow:0 1px 6px rgba(0,0,0,0.35);display:none;';
            var tipHead = document.createElement('div');
            tipHead.style.cssText = 'display:flex;justify-content:space-between;gap:16px;margin-bottom:4px;white-space:nowrap;';
            var tipSelector = document.createElement('span');
            tipSelector.style.cssText = 'font-weight:600;color:#881280;overflow:hidden;text-overflow:ellipsis;';
            var tipDims = document.createElement('span');
            tipDims.style.cssText = 'color:#5f6368;';
            tipHead.appendChild(tipSelector);
            tipHead.appendChild(tipDims);
            var tipRows = document.createElement('div');
            tip.appendChild(tipHead);
            tip.appendChild(tipRows);
            document.body.appendChild(tip);
            function buildSelector(el) {
                var tag = el.tagName ? el.tagName.toLowerCase() : '';
                if (el.id) return tag + '#' + el.id;
                if (el.className && typeof el.className === 'string' && el.className.trim()) {
                    var first = el.className.trim().split(/ +/)[0];
                    if (first) return tag + '.' + first;
                }
                return tag;
            }
            // rgb()/rgba() → #RRGGBB, or #RRGGBBAA when partly transparent (as Chrome's Inspect shows it).
            function parseColor(c) {
                var m = c && c.match(/rgba?[(]([^)]*)[)]/);
                if (!m) return null;
                var p = m[1].split(',').map(function(x) { return parseFloat(x); });
                var a = p.length > 3 ? p[3] : 1;
                function hx(n) { var h = Math.round(n).toString(16).toUpperCase(); return h.length < 2 ? '0' + h : h; }
                var hex = '#' + hx(p[0]) + hx(p[1]) + hx(p[2]) + (a < 1 ? hx(a * 255) : '');
                return { hex: hex, alpha: a, css: c };
            }
            function round2(n) { return Math.round(n * 100) / 100; }
            function boxShorthand(cs, prop) {
                var v = ['top', 'right', 'bottom', 'left'].map(function(side) { return cs.getPropertyValue(prop + '-' + side); });
                if (v[0] === v[1] && v[1] === v[2] && v[2] === v[3]) return v[0];
                if (v[0] === v[2] && v[1] === v[3]) return v[0] + ' ' + v[1];
                if (v[1] === v[3]) return v[0] + ' ' + v[1] + ' ' + v[2];
                return v.join(' ');
            }
            function addRow(label, value, swatchColor) {
                var row = document.createElement('div');
                row.style.cssText = 'display:flex;justify-content:space-between;gap:16px;white-space:nowrap;';
                var l = document.createElement('span');
                l.style.cssText = 'color:#5f6368;flex:none;';
                l.textContent = label;
                var v = document.createElement('span');
                v.style.cssText = 'overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:4px;min-width:0;';
                if (swatchColor) {
                    var sw = document.createElement('span');
                    sw.style.cssText = 'flex:none;width:10px;height:10px;border:1px solid #9aa0a6;background:' + swatchColor + ';';
                    v.appendChild(sw);
                }
                var t = document.createElement('span');
                t.style.cssText = 'overflow:hidden;text-overflow:ellipsis;';
                t.textContent = value;
                v.appendChild(t);
                row.appendChild(l);
                row.appendChild(v);
                tipRows.appendChild(row);
            }
            // Estimate how many characters fit on one line: content width (box minus padding
            // and border) divided by the measured width of a character in this element's font,
            // plus letter-spacing. "avg" uses mixed text; "caps" uses uppercase + digits (wider).
            var measureCtx = document.createElement('canvas').getContext('2d');
            var SAMPLE_AVG = 'The quick brown fox jumps over the lazy dog 0123456789';
            var SAMPLE_CAPS = 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG 0123456789';
            function charsPerLine(el, cs, r) {
                if (!measureCtx) return null;
                var px = function(v) { return parseFloat(v) || 0; };
                var contentW = r.width - px(cs.paddingLeft) - px(cs.paddingRight) - px(cs.borderLeftWidth) - px(cs.borderRightWidth);
                if (contentW <= 0) return null;
                measureCtx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
                var ls = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing);
                function fit(sample) {
                    var w = measureCtx.measureText(sample).width / sample.length + ls;
                    return w > 0 ? Math.floor(contentW / w) : 0;
                }
                return { avg: fit(SAMPLE_AVG), caps: fit(SAMPLE_CAPS), width: contentW, ls: ls };
            }
            function addSection() {
                var sec = document.createElement('div');
                sec.style.cssText = 'margin:5px 0 4px;border-top:1px solid #e0e0e0;';
                tipRows.appendChild(sec);
            }
            function showTip(el) {
                var r = el.getBoundingClientRect();
                var cs = window.getComputedStyle(el);
                tipSelector.textContent = buildSelector(el);
                tipDims.textContent = round2(r.width) + ' × ' + round2(r.height);
                tipRows.textContent = '';
                var px = function(v) { return parseFloat(v) || 0; };
                // Block group: the box itself, ending with the real space left for text.
                addSection();
                var bg = parseColor(cs.backgroundColor);
                if (bg && bg.alpha > 0) addRow('Background', bg.hex, bg.css);
                var pad = boxShorthand(cs, 'padding');
                if (pad !== '0px') addRow('Padding', pad);
                if (cs.borderTopStyle !== 'none' && cs.borderTopWidth !== '0px') {
                    var bc = parseColor(cs.borderTopColor);
                    addRow('Border', cs.borderTopWidth + ' ' + cs.borderTopStyle + (bc ? ' ' + bc.hex : ''), bc ? bc.css : '');
                }
                var mar = boxShorthand(cs, 'margin');
                if (mar !== '0px') addRow('Margin', mar);
                var contentH = r.height - px(cs.paddingTop) - px(cs.paddingBottom) - px(cs.borderTopWidth) - px(cs.borderBottomWidth);
                var cpl = charsPerLine(el, cs, r);
                if (cpl) addRow('Text space', round2(cpl.width) + ' × ' + round2(Math.max(0, contentH)));
                // Text group: how text inside the box is set.
                addSection();
                addRow('Font', cs.fontSize + ' ' + cs.fontFamily + (cs.fontWeight !== '400' ? ' (' + cs.fontWeight + ')' : ''));
                var color = parseColor(cs.color);
                if (color) addRow('Color', color.hex, color.css);
                addRow('Line height', cs.lineHeight);
                if (cs.letterSpacing && cs.letterSpacing !== 'normal' && cs.letterSpacing !== '0px') addRow('Letter spacing', cs.letterSpacing);
                if (cs.textAlign && cs.textAlign !== 'start') addRow('Text align', cs.textAlign);
                if (cpl) addRow('Chars / line', (cpl.caps === cpl.avg ? cpl.avg : cpl.caps + ' ~ ' + cpl.avg) + ' chars');
                tip.style.display = 'block';
                var topVal = r.top - tip.offsetHeight - 4;
                if (topVal < 8) topVal = r.bottom + 4;
                var maxLeft = window.innerWidth - tip.offsetWidth - 4;
                tip.style.left = Math.max(4, Math.min(maxLeft, r.left + (r.width / 2) - (tip.offsetWidth / 2))) + 'px';
                tip.style.top = topVal + 'px';
            }
            function hideTip() { tip.style.display = 'none'; }
            function clearHover() {
                if (hoveredEl) { hoveredEl.style.outline = ''; hoveredEl = null; }
                if (hoveredParent) { hoveredParent.style.outline = ''; hoveredParent = null; }
                hideTip();
            }
            document.addEventListener('mouseover', (e) => {
                var t = e.target.closest('[data-source-line]');
                if (!t) return;
                var parentWithLine = t.parentElement ? t.parentElement.closest('[data-source-line]') : null;
                clearHover();
                hoveredEl = t;
                hoveredParent = parentWithLine;
                t.style.outline = '2px solid orange';
                if (parentWithLine) parentWithLine.style.outline = '2px dashed rgba(255,165,0,0.45)';
                showTip(t);
            });
            document.addEventListener('mouseout', (e) => {
                var t = e.target.closest('[data-source-line]');
                if (!t) return;
                var parentWithLine = t.parentElement ? t.parentElement.closest('[data-source-line]') : null;
                if (e.relatedTarget && (t.contains(e.relatedTarget) || (parentWithLine && parentWithLine.contains(e.relatedTarget)))) return;
                clearHover();
            });
            document.addEventListener('click', (e) => {
                e.stopPropagation();
                if (justDragged) {
                    // This click is the tail end of an edge-drag mouseup, not a real
                    // element pick — consume it without touching the current activation.
                    justDragged = false;
                    return;
                }
                const target = e.target.closest('[data-source-line]');
                if (target) {
                    const line = target.getAttribute('data-source-line');
                    // Activate the EXACT clicked element right away — don't wait on the
                    // editor round-trip, and don't re-derive it by line number later (that
                    // querySelectorAll-by-line can land on a parent sharing the same line).
                    lastClickLine = line;
                    lastClickAt = Date.now();
                    activateElements([target], parseInt(line, 10));
                    window.parent.postMessage({ command: 'jumpToCode', line: line }, '*');
                } else {
                     clearPreviewLineHighlight();
                     const t = e.target;
                     window.parent.postMessage({
                        command: 'jumpToCode',
                        tag: t.tagName.toLowerCase(),
                        className: t.className,
                        id: t.id
                     }, '*');
                }
            });
        })();
    </script>
    `;
    if (content.includes('</body>')) {
        return content.replace('</body>', script + '</body>');
    }
    return content + script;
}
