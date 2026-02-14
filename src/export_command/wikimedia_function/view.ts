/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Rowe Wilson Frederisk Holme. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';
import type MWBot from 'mwbot';
import { Action, ContextModel, alterNativeValues, Prop } from './args';
import { GetViewResult, ViewConvert } from '../../interface_definition/api_interface/getView';
import { getDefaultBot } from './bot';
import { getContentInfo } from './page';
import { showMWErrorMessage } from './err_msg';

/**
 * webview panel
 */
let previewCurrentPanel: vscode.WebviewPanel | undefined;
/**
 * The URI of the document currently being previewed
 */
let previewDocumentUri: vscode.Uri | undefined;
/**
 * Debounce timer for auto-update
 */
let updateTimer: NodeJS.Timeout | undefined;
/**
 * Disposables for event listeners
 */
let eventListenersDisposables: vscode.Disposable[] = [];
/**
 * Flag to enable debug logging
 */
const DEBUG_AUTO_UPDATE = false;

export function getPageViewFactory() {
    return async function getPageView(): Promise<void> {
        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("wikitext");

        const pageTitle: string | undefined = await vscode.window.showInputBox({
            prompt: "Enter the page name here.",
            ignoreFocusOut: true
        });
        if (!pageTitle) { return undefined; }

        const args: Record<string, string> = {
            action: Action.parse,
            page: pageTitle,
            prop: alterNativeValues(
                Prop.text,
                Prop.displayTitle,
                Prop.categoriesHTML,
                (config.get("getCss") ? Prop.headHTML : undefined)
            ),
        };
        if (config.get("redirects")) {
            args['redirects'] = "true";
        }

        const tBot: MWBot | undefined = await getDefaultBot();
        if (!tBot) {
            return undefined;
        }

        const baseHref: string = config.get("transferProtocol") as string + config.get('host') + config.get("articlePath");

        showViewer("pageViewer", "WikiViewer", args, tBot, baseHref);
    };
}

export function getPreviewFactory(extension: vscode.ExtensionContext) {
    // Helper function to update preview
    async function updatePreview(document: vscode.TextDocument): Promise<void> {
        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] updatePreview called for:', document.uri.toString());
        }

        if (!previewCurrentPanel || !document) {
            if (DEBUG_AUTO_UPDATE) {
                console.log('[Wikitext Preview] No panel or document');
            }
            return;
        }

        // Only update if the document is wikitext
        if (document.languageId !== 'wikitext') {
            if (DEBUG_AUTO_UPDATE) {
                console.log('[Wikitext Preview] Not a wikitext document:', document.languageId);
            }
            return;
        }

        // Only update if this is the document being previewed
        if (previewDocumentUri && document.uri.toString() !== previewDocumentUri.toString()) {
            if (DEBUG_AUTO_UPDATE) {
                console.log('[Wikitext Preview] Different document');
            }
            return;
        }

        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] Updating preview...');
        }

        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("wikitext");
        const sourceText: string = document.getText();
        if (!sourceText) { return; }
        const contentInfo = getContentInfo(sourceText);

        const args: Record<string, string | undefined> = {
            'action': Action.parse,
            'text': contentInfo.content,
            'title': !(contentInfo.info?.pageTitle) ? undefined : contentInfo.info.pageTitle,
            'prop': alterNativeValues(
                Prop.text,
                Prop.displayTitle,
                Prop.categoriesHTML,
                (config.get("getCss") ? Prop.headHTML : undefined)
            ),
            'contentmodel': !(contentInfo.info?.contentModel) ? ContextModel.wikitext : contentInfo.info.contentModel,
            'pst': "why_not",
            'disableeditsection': "yes"
        };

        const tBot: MWBot | undefined = await getDefaultBot();
        if (!tBot) {
            return;
        }

        const baseHref: string = config.get("transferProtocol") as string + config.get('host') + config.get("articlePath");
        const viewerTitle = "WikitextPreviewer";

        await showViewer(previewCurrentPanel, viewerTitle, args, tBot, baseHref);
    }

    // Setup event listeners for auto-update
    function setupAutoUpdate(context: vscode.ExtensionContext): void {
        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] Setting up auto-update listeners');
        }

        // Dispose old listeners if they exist
        disposeAutoUpdateListeners();

        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("wikitext");
        const updateMode = config.get("previewUpdateMode") as string || "onSave";

        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] Update mode:', updateMode);
        }

        if (updateMode === "manual") {
            // No auto-update
            return;
        }

        // Listen for document save events
        if (updateMode === "onSave") {
            const saveListener = vscode.workspace.onDidSaveTextDocument((savedDoc) => {
                if (DEBUG_AUTO_UPDATE) {
                    console.log('[Wikitext Preview] Document saved:', savedDoc.uri.toString());
                    console.log('[Wikitext Preview] Preview document:', previewDocumentUri?.toString());
                }
                if (savedDoc.uri.toString() === previewDocumentUri?.toString()) {
                    if (DEBUG_AUTO_UPDATE) {
                        console.log('[Wikitext Preview] Triggering update on save');
                    }
                    updatePreview(savedDoc);
                }
            });
            eventListenersDisposables.push(saveListener);
            context.subscriptions.push(saveListener);
        }

        // Listen for document change events (with debounce)
        if (updateMode === "onChange") {
            const changeListener = vscode.workspace.onDidChangeTextDocument((event) => {
                if (event.document.uri.toString() === previewDocumentUri?.toString()) {
                    if (DEBUG_AUTO_UPDATE) {
                        console.log('[Wikitext Preview] Document changed, scheduling update');
                    }
                    // Clear existing timer
                    if (updateTimer) {
                        clearTimeout(updateTimer);
                    }
                    
                    // Set new timer with debounce delay
                    const delay = config.get("previewUpdateDelay") as number || 1000;
                    updateTimer = setTimeout(() => {
                        if (DEBUG_AUTO_UPDATE) {
                            console.log('[Wikitext Preview] Triggering update on change');
                        }
                        updatePreview(event.document);
                    }, delay);
                }
            });
            eventListenersDisposables.push(changeListener);
            context.subscriptions.push(changeListener);
        }

        // Listen for configuration changes to update listeners
        const configChangeListener = vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration('wikitext.previewUpdateMode') || 
                e.affectsConfiguration('wikitext.previewUpdateDelay')) {
                if (DEBUG_AUTO_UPDATE) {
                    console.log('[Wikitext Preview] Configuration changed, re-setting up listeners');
                }
                // Re-setup listeners with new config
                if (previewCurrentPanel && previewDocumentUri) {
                    setupAutoUpdate(context);
                }
            }
        });
        eventListenersDisposables.push(configChangeListener);
        context.subscriptions.push(configChangeListener);
    }

    // Helper function to dispose all auto-update listeners
    function disposeAutoUpdateListeners(): void {
        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] Disposing old listeners');
        }
        eventListenersDisposables.forEach(disposable => disposable.dispose());
        eventListenersDisposables = [];
    }

    return async function getPreview(): Promise<void> {
        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("wikitext");

        /** document text */
        const activeEditor = vscode.window.activeTextEditor;
        if (!activeEditor) { return undefined; }
        
        const document = activeEditor.document;
        const sourceText: string | undefined = document.getText();
        if (!sourceText) { return undefined; }
        const contentInfo = getContentInfo(sourceText);

        /** arguments */
        const args: Record<string, string | undefined> = {
            'action': Action.parse,
            'text': contentInfo.content,
            'title': !(contentInfo.info?.pageTitle) ? undefined : contentInfo.info.pageTitle,
            'prop': alterNativeValues(
                Prop.text,
                Prop.displayTitle,
                Prop.categoriesHTML,
                (config.get("getCss") ? Prop.headHTML : undefined)
            ),
            'contentmodel': !(contentInfo.info?.contentModel) ? ContextModel.wikitext : contentInfo.info.contentModel,
            'pst': "why_not",
            'disableeditsection': "yes"
        };

        const viewerTitle = "WikitextPreviewer";

        // if no panel, create one
        if (!previewCurrentPanel) {
            if (DEBUG_AUTO_UPDATE) {
                console.log('[Wikitext Preview] Creating new preview panel');
            }
            // if there is no panel, try to create new one.
            previewCurrentPanel = vscode.window.createWebviewPanel(
                "previewer", viewerTitle, vscode.ViewColumn.Beside, {
                enableScripts: config.get("enableJavascript"),
            });
            // register for events that release resources.
            previewCurrentPanel.onDidDispose(() => {
                if (DEBUG_AUTO_UPDATE) {
                    console.log('[Wikitext Preview] Panel disposed, cleaning up');
                }
                previewCurrentPanel = undefined;
                previewDocumentUri = undefined;
                if (updateTimer) {
                    clearTimeout(updateTimer);
                    updateTimer = undefined;
                }
                disposeAutoUpdateListeners();
            }, null, extension.subscriptions);
        } else {
            if (DEBUG_AUTO_UPDATE) {
                console.log('[Wikitext Preview] Reusing existing preview panel');
            }
        }

        // Store the document URI being previewed
        previewDocumentUri = document.uri;

        if (DEBUG_AUTO_UPDATE) {
            console.log('[Wikitext Preview] Preview document set to:', previewDocumentUri.toString());
        }

        // Setup auto-update listeners
        setupAutoUpdate(extension);

        const tBot: MWBot | undefined = await getDefaultBot();
        if (!tBot) {
            return undefined;
        }

        const baseHref: string = config.get("transferProtocol") as string + config.get('host') + config.get("articlePath");

        showViewer(previewCurrentPanel, viewerTitle, args, tBot, baseHref);
    };
}

/**
 *
 * @param currentPanel where to show
 * @param viewerTitle viewer title
 * @param args post args
 * @param tBot account
 * @param baseURI url base
 * @returns task
 */
export async function showViewer(currentPanel: vscode.WebviewPanel | string, viewerTitle: string, args: Record<string, string | undefined>, tBot: MWBot, baseURI: string): Promise<void> {
    const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("wikitext");

    const barMessage: vscode.Disposable = vscode.window.setStatusBarMessage("Wikitext: Getting view...");
    try {
        const result: unknown = await tBot.request(args);
        const re: GetViewResult = ViewConvert.toResult(result);
        if (!re.parse) { return undefined; }

        const baseElem = `<base href="${baseURI}" />`;

        const style = `<style>${config.get("previewCssStyle")}</style>`;

        // Add MathJax script if enabled
        const enableMathJax = config.get("enableMathJax") as boolean;
        const mathJaxConfig = config.get("mathJaxConfig") as string;
        const mathJaxDelimiters = config.get("mathJaxDelimiters") as string;

        // Build delimiter configuration based on selected preset
        let inlineMath: string[][] = [];
        let displayMath: string[][] = [];

        switch (mathJaxDelimiters) {
            case "ams-only":
                inlineMath = [['\\(', '\\)']];
                displayMath = [['\\[', '\\]']];
                break;
            case "extended":
                inlineMath = [['$', '$'], ['\\(', '\\)']];
                displayMath = [['$$', '$$'], ['\\[', '\\]'], ['|', '|']];
                break;
            case "default":
            default:
                inlineMath = [['$', '$'], ['\\(', '\\)']];
                displayMath = [['$$', '$$'], ['\\[', '\\]']];
                break;
        }

        const delimiterConfig = `
var inlineMath = ${JSON.stringify(inlineMath)};
var displayMath = ${JSON.stringify(displayMath)};`;

        const htmlHead: string = re.parse.headhtml?.["*"]?.replace("<head>", "<head>" + baseElem + style) ?? `<!DOCTYPE html><html><head>${baseElem + style}</head><body>`;
        const htmlText: string = re.parse.text?.["*"] ?? '';
        const htmlCategories: string = re.parse.categorieshtml?.["*"] ? "<hr />" + re.parse.categorieshtml?.["*"] : "";
        
        // Place MathJax script before closing body tag
        const mathJaxScript = enableMathJax ? `<script async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/${mathJaxConfig}.js"></script>
<script>
${delimiterConfig}
window.MathJax = {
  tex: {
    inlineMath: inlineMath,
    displayMath: displayMath
  },
  svg: { fontCache: 'global' }
};
</script>` : '';
        const htmlEnd = mathJaxScript + `</body></html>`;

        const html: string = htmlHead + htmlText + htmlCategories + htmlEnd;

        if (typeof (currentPanel) === "string") {
            currentPanel = vscode.window.createWebviewPanel(currentPanel, viewerTitle, vscode.ViewColumn.Active, { enableScripts: config.get("enableJavascript") });
        }
        currentPanel.webview.html = html;
        currentPanel.title = `${viewerTitle}: ${re.parse.displaytitle}`;
    }
    catch (error) {
        showMWErrorMessage('getView', error);
    }
    finally {
        barMessage.dispose();
    }
}
