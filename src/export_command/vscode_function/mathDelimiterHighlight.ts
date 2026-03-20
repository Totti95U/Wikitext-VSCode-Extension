/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Rowe Wilson Frederisk Holme. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';

const LANG_ID = 'wikitext';

type DelimiterMode = 'default' | 'ams-only' | 'extended' | string;

function getDelimiterMode(): DelimiterMode {
    const config = vscode.workspace.getConfiguration('wikitext');
    return (config.get('mathJaxDelimiters') as DelimiterMode | undefined) ?? 'default';
}

function getDelimiterRanges(document: vscode.TextDocument, mode: DelimiterMode): vscode.Range[] {
    const text = document.getText();
    const ranges: vscode.Range[] = [];
    const occupied = new Set<number>();

    const addRange = (start: number, len: number) => {
        if (start < 0 || len <= 0) {
            return;
        }
        for (let i = 0; i < len; i++) {
            if (occupied.has(start + i)) {
                return;
            }
        }
        for (let i = 0; i < len; i++) {
            occupied.add(start + i);
        }
        ranges.push(new vscode.Range(document.positionAt(start), document.positionAt(start + len)));
    };

    const applyPattern = (re: RegExp, len = 2) => {
        re.lastIndex = 0;
        let m = re.exec(text);
        while (m) {
            addRange(m.index, len);
            m = re.exec(text);
        }
    };

    // AMS delimiters are always highlighted.
    applyPattern(/(?<!\\)\\\(/g, 2);
    applyPattern(/(?<!\\)\\\)/g, 2);
    applyPattern(/(?<!\\)\\\[/g, 2);
    applyPattern(/(?<!\\)\\\]/g, 2);

    if (mode !== 'ams-only') {
        // Highlight $$ delimiters first to avoid overlap with single $.
        applyPattern(/(?<!\\)\$\$(?!\$)/g, 2);

        // Single-dollar delimiters (same constraints as grammar rules).
        applyPattern(/(?<![\\\w\$])\$(?![\$\s\d])/g, 1);
        applyPattern(/(?<![\\\s])\$(?![\$\w])/g, 1);
    }

    return ranges;
}

export function registerMathDelimiterHighlighter(context: vscode.ExtensionContext): void {
    const delimiterDecoration = vscode.window.createTextEditorDecorationType({
        color: new vscode.ThemeColor('editorBracketHighlight.foreground2')
    });

    const updateEditor = (editor: vscode.TextEditor | undefined) => {
        if (!editor || editor.document.languageId !== LANG_ID) {
            return;
        }
        const mode = getDelimiterMode();
        const ranges = getDelimiterRanges(editor.document, mode);
        editor.setDecorations(delimiterDecoration, ranges);
    };

    const updateVisibleEditors = () => {
        for (const editor of vscode.window.visibleTextEditors) {
            updateEditor(editor);
        }
    };

    context.subscriptions.push(delimiterDecoration);
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(updateEditor));
    context.subscriptions.push(vscode.window.onDidChangeVisibleTextEditors(updateVisibleEditors));
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument((e) => {
        for (const editor of vscode.window.visibleTextEditors) {
            if (editor.document.uri.toString() === e.document.uri.toString()) {
                updateEditor(editor);
            }
        }
    }));
    context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('wikitext.mathJaxDelimiters')) {
            updateVisibleEditors();
        }
    }));

    updateVisibleEditors();
}
