<!-- markdownlint-disable MD033 -->
# Wikitext Markup Language Support Extension for Visual Studio Code

This is a forked version of the original [Wikitext Markup Language Support Extension for Visual Studio Code](https://github.com/Frederisk/Wikitext-VSCode-Extension), which is a Visual Studio Code Extension that provides support for Wikitext Markup language. This forked version adds some new features and improvements to the original extension, such as math render in preview and auto preview refreshing.

## How to install this extension

This forked version is not published on the Visual Studio Marketplace, but you can install it manually by downloading the `.vsix` file from the [releases page](https://github.com/Totti95U/Wikitext-VSCode-Extension/releases). After downloading the `.vsix` file, you can install it by following these steps:

1. Open Visual Studio Code.
2. Press `Ctrl + Shift + P` to open the command palette.
3. Type `Extensions: Install from VSIX...` and select it.
4. Select the downloaded `.vsix` file and click `Install`.

## New features and improvements

### Math render in preview

<img alt="" src="https://github.com/Totti95U/Wikitext-VSCode-Extension/blob/assets/assets/math-render.png?raw=true" width="768">

The original extension does not support math render in preview, but this forked version supports it by using [MathJax](https://www.mathjax.org/#gettingstarted). You can write math formulas in Wikitext and they will be rendered correctly in the preview.

To use this feature, you need to enable `Wikitext: Enable JavaScript` and `Wikitext: Enable Math Jax` in settings, and then you can write math formulas in your Wikitext files.

You can change dilimiters of math formulas in settings, the default delimiters are `$$...$$` and `\[...\]` for block math and `$...$` and `\(...\)` for inline math.

| Delimiter Type | Delimiter |
| --- | --- |
| default | block: `$$...$$` or `\[...\]`<br>inline: `$...$` or `\(...\)` |
| ams-only | block: `\[...\]`<br>inline: `\(...\)` |
| extended | block: `$$...$$` or `\[...\]`<br>inline: `$...$` or `\(...\)` or `\|...\|` |

### Auto preview refreshing

The original extension does not support auto preview refreshing, but this forked version supports it. When you save your Wikitext file, the preview will be automatically refreshed to show the latest changes.

You can choose preview update mode in settings. The default mode is `onSave`, which means the preview will be refreshed when you save the file. You can also choose `onChange`, which means the preview will be refreshed when you type in the file, but this may cause performance issues for large files. Of course, you can also choose `manual`, which means the preview will only be refreshed when you click the refresh button in the preview.

| Update Mode | Description |
| --- | --- |
| onSave | Refresh the preview when you save the file. |
| onChange | Refresh the preview when you type in the file. |
| manual | Never refresh the preview automatically. |

---

# Original description

This Visual Studio Code Extension provides support of Wikitext Markup language. With this extension, you can more easily discover your grammatical problems through the marked and styled text. The plugin is based on MediaWiki's Wikitext standard, but the rules are somewhat stricter, which helps users write text that is easier to read and maintain.

Of course, the development of this extension is short, and there may be some errors in operation and labeling. If you find a problem, please report it to me immediately for resolution.

If you get help with this project, give this project a star or recommend it to others, thanks!😸

## Enhancement Tools

### WikiParser Language Server

- [WikiParser Language Server](https://github.com/bhsd-harry/vscode-extension-wikiparser) is a powerful tool that brings you better code folding, syntax error prompts, file outline and other features!

#### WikiParser Usage

- Install WikiParser Language Server through the extensions store (such as [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=Bhsd.vscode-extension-wikiparser)) or [download the vsix file yourself](https://github.com/bhsd-harry/vscode-extension-wikiparser).
- Find `wikitext.wikiparser.enable` in settings and enable it.
- Press `F1` and execute the command `wikitext.restartLsp` or restart VSCode to apply changes.

#### WikiParser Previews

- <img alt="" src="https://github.com/user-attachments/assets/449065c2-fddc-4636-8ee1-d897afc5afe7" width="768">
- <img alt="" src="https://github.com/user-attachments/assets/5705d3b8-b77b-4142-87c9-3ff7c35c7bbe" width="768">

### Wikitext Extension Gadget

- Now you can add [Wikitext Extension Gadget](https://github.com/Frederisk/Wikitext-Extension-Gadget) as a user gadget on your wiki site. And you will get a button to open VSCode directly in your browser to edit the page!

    Go to the gadget's repository page to learn more.

    <img alt="Wikitext Extension Gadget" src="https://user-images.githubusercontent.com/29837738/127597149-5f44306a-a9ee-461a-8022-bd39f8ce3852.gif" width="768"/>

## Features

- Color and style annotations of Wikitext can make it easier for users to intuitively find problems in writing grammatical formats.

    <img alt="Code main page" src="https://user-images.githubusercontent.com/29837738/120096683-7a217900-c15f-11eb-9f9c-b4d77ecce486.png" width="768"/>

- Automatic matching and closing of simple parentheses reduces unnecessary double typing.

    <img alt="Code video" src="https://user-images.githubusercontent.com/29837738/120096717-a6d59080-c15f-11eb-9921-e5555de74f29.gif" width="768"/>

- The special comment syntax\(`<!--#region-->`&`<!--#endregion-->`\) can folds the code for easy reading.

    <img alt="Code region" src="https://user-images.githubusercontent.com/29837738/120096736-c076d800-c15f-11eb-8f70-7cfdd73a3307.gif" width="768"/>

- Press `Ctrl + Shift + V` or click the Preview icon in the title menu bar directly in the Wikitext content to get a parsed preview of Wikitext in the currently active text editor.

    <img alt="Code previewer" src="https://user-images.githubusercontent.com/29837738/120096761-ddaba680-c15f-11eb-8d14-f0705f7d39ba.gif" width="768">

- Enter `@[name]` to get a snippet of wikitext. Such as `@table`, `@region`, `@title`...

    <img alt="Code snippets" src="https://user-images.githubusercontent.com/29837738/120096799-0af85480-c160-11eb-8a34-f47603a41935.gif" width="768">

- You can modify the website content by logging in directly in VSCode! Enter the settings page, search Wikitext and find the username and password items, and fill in them. Then press `F1` in the text editor, select `Post your page to the website`!

- Obtain the Wikitext source code directly in VSCode according to the page name without opening the web page. Press `F1` and select `Pull page to edit` to use this function.

- Browse the page by entering the page name. Press `F1` then select `View the page`.

## Release Notes

- Add better support for private wikis.
- Fix multiple pipes in one table row syntax error.

## Usage

### Usage Requirements

Please ensure that your VSCode version is higher than 1.64.0, this version requirements may change in the future.

Generally, make sure that your VSCode is always the latest version.

## Development

### Development Requirements

- [Node.js](https://nodejs.org) (with npm) at least v16.

### How to build this extension yourself

Firstly, clone this repository and change directory to the repository, then install VS Code Extension Manager and other packages:

```bash
npm install -g yarn # install yarn classic
yarn install # Install all dependencies
```

Package this project and you will get a `.vsix` file:

```bash
yarn run package
```

This is it!

<!-- ## Extension Settings
Include if your extension adds any VS Code settings through the `contributes.configuration` extension point.
For example:
This extension contributes the following settings:
* `myExtension.enable`: enable/disable this extension
* `myExtension.thing`: set to `blah` to do something -->
<!-- ## Known Issues
Calling out known issues can help limit users opening duplicate issues against your extension. -->
