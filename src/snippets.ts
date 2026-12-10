import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

/**
 * XSLT snippets: load the Markdown snippet file (built-in resources/snippets/xslt-snippets.md or
 * the xslt-viewer.snippetsFile setting) and the xslt-viewer.showSnippets insert command.
 */

interface XsltSnippetEntry {
    label: string;
    detail?: string;
    body: string;
}

/** Parse Markdown snippet file: ## Label, optional detail, then ```xml or ```xsl code block. Body gets syntax highlighting in the IDE. */
function parseSnippetMd(raw: string): XsltSnippetEntry[] {
    const out: XsltSnippetEntry[] = [];
    const re = /^##\s+(.+)$\r?\n([\s\S]*?)^```(?:xml|xsl)?\s*\r?\n([\s\S]*?)^```/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) {
        const label = m[1].trim();
        const detailBlock = m[2].trim();
        const detail = detailBlock.split(/\r?\n/)[0]?.trim() || undefined;
        const body = m[3].replace(/\r\n/g, '\n').trimEnd();
        if (label) out.push({ label, detail, body });
    }
    return out;
}

function loadXsltSnippets(context: vscode.ExtensionContext): XsltSnippetEntry[] {
    const config = vscode.workspace.getConfiguration('xslt-viewer');
    const customPath = config.get<string>('snippetsFile')?.trim();
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';

    let filePath: string;
    if (customPath) {
        filePath = path.isAbsolute(customPath) ? customPath : path.join(workspaceRoot, customPath);
        if (!path.extname(filePath)) filePath = filePath + '.md';
    } else {
        filePath = path.join(context.extensionPath, 'resources', 'snippets', 'xslt-snippets.md');
    }

    try {
        if (!fs.existsSync(filePath)) return [];
        const raw = fs.readFileSync(filePath, 'utf-8');
        return parseSnippetMd(raw);
    } catch (e) {
        console.warn('XSLT Viewer: failed to load snippets from', filePath, e);
        return [];
    }
}

/** Registers the `xslt-viewer.showSnippets` command (quick pick, then insert at every cursor). */
export function registerSnippetsCommand(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand('xslt-viewer.showSnippets', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showInformationMessage('No active editor to insert a snippet into.');
                return;
            }

            const languageId = editor.document.languageId;
            if (languageId !== 'xsl' && languageId !== 'xml') {
                vscode.window.showInformationMessage('XSLT snippets are only available in XML / XSLT files.');
                return;
            }

            const snippets = loadXsltSnippets(context);
            if (snippets.length === 0) {
                vscode.window.showWarningMessage(
                    'No XSLT snippets found. Edit resources/snippets/xslt-snippets.md or set xslt-viewer.snippetsFile.'
                );
                return;
            }

            const items: vscode.QuickPickItem[] = snippets.map(s => ({
                label: s.label,
                detail: s.detail ?? '',
            }));

            const picked = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select an XSLT snippet to insert',
                matchOnDetail: true,
            });
            if (!picked) return;

            const snippet = snippets.find(s => s.label === picked.label);
            if (!snippet?.body) return;

            await editor.edit(editBuilder => {
                for (const sel of editor.selections) {
                    editBuilder.insert(sel.active, snippet.body);
                }
            });
        })
    );
}
