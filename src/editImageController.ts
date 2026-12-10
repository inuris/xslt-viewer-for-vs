// Edit Image panel controller: creates/reuses the "Edit Image" webview and handles its messages.
// Extracted from extension.ts; the preview panel and refresh logic are injected through `deps`.
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { handleSaveImage, applyReplaceImage, type ImageInfo } from './images';
import { getEditImagePanelHtml } from './editImagePanel';

let editPanel: vscode.WebviewPanel | undefined = undefined;
let editPendingInit: { range: ImageInfo['range']; currentImageDataUri: string } | null = null;

export function openEditImagePanel(
    context: vscode.ExtensionContext,
    init: { range: ImageInfo['range']; currentImageDataUri: string },
    deps: { getPreviewPanel: () => vscode.WebviewPanel | undefined; refreshPreview: () => void }
): void {
    editPendingInit = {
        range: init.range,
        currentImageDataUri: init.currentImageDataUri,
    };
    if (!editPanel) {
        editPanel = vscode.window.createWebviewPanel(
            'xsltEditImage',
            'Edit Image',
            vscode.ViewColumn.One,
            { enableScripts: true }
        );
        editPanel.iconPath = {
            light: vscode.Uri.joinPath(context.extensionUri, 'resources', 'icons', 'edit-image-light.svg'),
            dark: vscode.Uri.joinPath(context.extensionUri, 'resources', 'icons', 'edit-image-dark.svg'),
        };
        editPanel.onDidDispose(() => {
            const previewPanel = deps.getPreviewPanel();
            if (previewPanel) {
                previewPanel.webview.postMessage({ command: 'previewResetImage' });
            }
            editPanel = undefined;
            editPendingInit = null;
        }, null, context.subscriptions);
        editPanel.webview.onDidReceiveMessage(async (msg: { command: string; dataUri?: string; oldDataUri?: string; range?: ImageInfo['range']; base64?: string; mime?: string }) => {
            if (!editPanel) return;
            if (msg.command === 'editImageReady' && editPendingInit) {
                editPanel.webview.postMessage({
                    command: 'init',
                    range: editPendingInit.range,
                    currentImageDataUri: editPendingInit.currentImageDataUri,
                });
                editPendingInit = null;
            }
            if (msg.command === 'editImagePickFile') {
                const uris = await vscode.window.showOpenDialog({
                    filters: { Images: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'] },
                });
                if (uris?.[0]) {
                    const buf = fs.readFileSync(uris[0].fsPath);
                    const b64 = buf.toString('base64');
                    const ext = path.extname(uris[0].fsPath).toLowerCase();
                    const mime = ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.gif' ? 'image/gif' : ext === '.svg' ? 'image/svg+xml' : ext === '.webp' ? 'image/webp' : 'image/png';
                    editPanel.webview.postMessage({
                        command: 'editImageFileData',
                        dataUri: `data:${mime};base64,${b64}`,
                    });
                }
            }
            if (msg.command === 'editImageSave' && msg.base64 && msg.mime) {
                await handleSaveImage(msg.base64, msg.mime);
            }
            if (msg.command === 'editImagePreview' && msg.dataUri && msg.oldDataUri) {
                const previewPanel = deps.getPreviewPanel();
                if (previewPanel) {
                    previewPanel.webview.postMessage({
                        command: 'previewReplaceImage',
                        oldDataUri: msg.oldDataUri,
                        previewDataUri: msg.dataUri,
                    });
                }
            }
            if (msg.command === 'editImagePreviewReset') {
                const previewPanel = deps.getPreviewPanel();
                if (previewPanel) {
                    previewPanel.webview.postMessage({ command: 'previewResetImage' });
                }
            }
            if (msg.command === 'editImageApply' && msg.range && msg.dataUri) {
                await applyReplaceImage(msg.range, msg.dataUri);
                editPanel.dispose();
                deps.refreshPreview();
            }
            if (msg.command === 'editImageDelete' && msg.range) {
                await applyReplaceImage(msg.range, '');
                editPanel.dispose();
                deps.refreshPreview();
            }
            if (msg.command === 'editImageCancel') {
                const previewPanel = deps.getPreviewPanel();
                if (previewPanel) {
                    previewPanel.webview.postMessage({ command: 'previewResetImage' });
                }
                editPanel.dispose();
            }
        }, undefined, context.subscriptions);
    }
    editPanel.webview.html = getEditImagePanelHtml(Date.now());
    editPanel.reveal(vscode.ViewColumn.One);
}
