import * as vscode from 'vscode';
import * as cp from 'child_process';
import * as path from 'path';
import { getPythonPath } from './setup';

/**
 * Run XSLT transformation via Python lxml script.
 * stdin: JSON { xmlContent, xsltContent }, stdout: result bytes (e.g. HTML).
 */
export function runPythonTransformation(
    context: vscode.ExtensionContext,
    xml: string,
    xslt: string
): Promise<string> {
    return new Promise((resolve, reject) => {
        const scriptPath = context.asAbsolutePath(path.join('resources', 'python', 'transform.py'));
        const pythonPath = getPythonPath();

        const proc = cp.spawn(pythonPath, [scriptPath]);
        let stdout = '';
        let stderr = '';

        // Decode as a stream: calling toString() on each chunk breaks multi-byte UTF-8
        // characters (e.g. Vietnamese text) that are split across chunk boundaries.
        proc.stdout.setEncoding('utf8');
        proc.stderr.setEncoding('utf8');
        proc.stdout.on('data', (d: string) => (stdout += d));
        proc.stderr.on('data', (d: string) => (stderr += d));

        proc.on('close', code => {
            if (code !== 0) reject(new Error(stderr || stdout));
            else resolve(stdout);
        });
        proc.on('error', err => reject(err));

        proc.stdin.write(JSON.stringify({ xmlContent: xml, xsltContent: xslt }));
        proc.stdin.end();
    });
}

/**
 * Literal output tag-start matcher shared by instrumentXslt and styleEdit.ts (same skip set:
 * comments, CDATA, closing tags, xsl: elements, processing instructions/doctype), so the line
 * numbers both compute match the data-source-line values in the preview. Always clone it with
 * `new RegExp(XSLT_OUTPUT_TAG_PATTERN.source, 'g')` before use (it is stateful with /g).
 */
export const XSLT_OUTPUT_TAG_PATTERN = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<((?!\/|xsl:|[?!])[a-zA-Z0-9_:-]+)([^>]*)>/g;

/**
 * Inject data-source-line attributes into output elements for click-to-jump.
 *
 * IMPORTANT: this scans the whole document (not line-by-line) and explicitly
 * skips over XML comments (<!-- ... -->) and CDATA sections (<![CDATA[ ... ]]>).
 * A naive per-line tag regex will happily "match" text inside a comment that
 * merely looks like a tag start (e.g. a comment containing `<someVarName`),
 * corrupting the comment's `-->` terminator and silently shifting the whole
 * document's element nesting. That previously caused libxslt errors such as
 * "element template only allowed as child of stylesheet" even though the
 * original XSLT file was perfectly valid.
 */
export function instrumentXslt(xsltContent: string): string {
    const pattern = new RegExp(XSLT_OUTPUT_TAG_PATTERN.source, 'g');
    let result = '';
    let lastIndex = 0;
    let line = 1;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(xsltContent)) !== null) {
        const [full, tagName, attributes] = match;

        // Count newlines between the previous match and this one to keep the line counter accurate.
        for (let i = lastIndex; i < match.index; i++) {
            if (xsltContent.charCodeAt(i) === 10) line++;
        }
        result += xsltContent.slice(lastIndex, match.index);

        if (tagName === undefined || attributes.includes('data-source-line')) {
            // Comment / CDATA section, or a tag that's already instrumented: leave untouched.
            result += full;
        } else {
            result += `<${tagName} data-source-line="${line}"${attributes}>`;
        }

        // Account for newlines inside the matched text itself before continuing.
        for (let i = match.index; i < pattern.lastIndex; i++) {
            if (xsltContent.charCodeAt(i) === 10) line++;
        }
        lastIndex = pattern.lastIndex;
    }

    result += xsltContent.slice(lastIndex);
    return result;
}
