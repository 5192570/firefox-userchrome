// ==UserScript==
// @name           Page Title in URL Bar (Modified)
// @description    Show page title in URL Bar.
// @version        2026-12-23-2
// @author         Merci chao (Modified)
// @homepageURL    https://github.com/5192570/firefox-userchrome#page-title-in-url-bar
// @changelogURL   https://github.com/5192570/firefox-userchrome#changelog-page-title-in-url-bar
// @supportURL     https://github.com/5192570/firefox-userchrome/issues/new
// @updateURL      https://github.com/5192570/firefox-userchrome/raw/refs/heads/main/PageTitle@Merci.chao.uc.js
// @license        MPL-2.0
// ==/UserScript==

/*
 * Modified version of "Page Title in URL Bar" by Merci chao.
 * Original: https://github.com/Merci-chao/userChrome.js
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

/* global
   gBrowser, Services, Cc, Ci, openURL, gURLBar, AboutReaderParent, gNotificationBox
*/
if (document.documentElement.matches(`[windowtype="navigator:browser"]`))
try {(()=>{
const SCRIPT_NAME = "Page Title in URL Bar (Modified)";
const SCRIPT_FILE_NAME = "PageTitle@Merci.chao.uc.js";

const DOCUMENT_GLOBAL = "documentGlobal" in document
	? "documentGlobal" : "ownerGlobal";

let prefs;
let prefBranchStr = "extensions.PageTitle@Private.";
{
	let defPrefs = {
		hideWww: false,
		highlightIdentityBox: true,
		showDomain: true,
		showSubTitle: true,
		showUriOnHover: true,
		decodeHashAndSearch: true,
		formattingEnabled: true,
		showUnicodeDomain: !Services.prefs.getBoolPref("network.IDN_show_punycode"),
		checkUpdate: 1,
		checkUpdateFrequency: 7,
		checkUpdateAutoApply: 1,
	};

	let setDefaultPrefs = (branch, data) => Object.entries(data).forEach(([name, value]) =>
		value != null && branch[`set${{string: "String", number: "Int", boolean: "Bool"}[typeof value]}Pref`](name, value)
	);
	let getPrefs = (branch, data) => Object.fromEntries(Object.entries(data)
		.filter(([, value]) => value != null)
		.map(([name, value]) => [name, branch[`get${{string:"String",number:"Int",boolean:"Bool"}[typeof value]}Pref`](name)]));
	setDefaultPrefs(Services.prefs.getDefaultBranch(prefBranchStr), defPrefs);
	prefs = getPrefs(Services.prefs.getBranch(prefBranchStr), defPrefs);
}

if (prefs.checkUpdate && (Date.now() / 1000 - prefs.checkUpdate) / 60 / 60 / 24 >= Math.max(prefs.checkUpdateFrequency, 1)) {
	Services.prefs.setIntPref(prefBranchStr + "checkUpdate", Date.now() / 1000);
	(async () => {
		let auto = prefs.checkUpdateAutoApply;
		let getVer = code => code?.match(/^\/\/\s*@version\s+(.+?)\s*$/mi)?.[1];
		let localFileURI = new Error().stack.match(/(?<=@).+?(?=:\d+:\d+$)/m)[0];
		let localScript = await (await fetch(localFileURI)).text();
		let updateURL = localScript.match(/^\/\/\s*@updateURL\s+(.+?)\s*$/mi)[1];
		let homeURL = "https://github.com/5192570/firefox-userchrome";
		let remoteScript = (await (await fetch(updateURL)).text()).trim();
		let local = getVer(localScript);
		let remote = getVer(remoteScript);
		if (
			!remote ||
			remote.localeCompare(local, undefined, {numeric: true}) <= 0
		)
			return;

		let l10n = {
			en: {
				message: `${SCRIPT_NAME} (${SCRIPT_FILE_NAME}) version ${remote} is released.`,
				update: "Update Now",
				updateKey: "N",
				download: "Update Manually",
				downloadKey: "M",
				changelog: "Changelog",
				changelogKey: "C",
				finished: "Done",
				finishedKey: "D",
				later: "Remind Tomorrow",
				laterKey: "R",
				link: "#changelog-page-title-in-url-bar",
				done: `${SCRIPT_NAME} has been updated to version ${remote}. You may restart Firefox to apply.`,
				error: `Failed to apply the update of ${SCRIPT_NAME} version ${remote}. Please ensure the file is not read-only or locked by another program:`,
			},
			ja: {
				message: `${SCRIPT_NAME}（${SCRIPT_FILE_NAME}）の新バージョン ${remote} がリリースされました。`,
				update: "今すぐ更新",
				download: "手動で更新",
				changelog: "変更履歴",
				finished: "完了",
				later: "明日再通知する",
				done: `${SCRIPT_NAME} ${remote} に更新しました。Firefox を再起動すると変更が適用になります。`,
				error: `${SCRIPT_NAME} バージョン ${remote} の更新処理に失敗しました。ファイルが読み取り専用でないこと、または他のプログラムによってロックされていないことを確認してください：`,
			},
		};
		l10n = Object.assign(l10n.en, l10n[(Services.locale.appLocale || Services.locale.appLocaleAsLangTag)?.split("-")[0]]);

		if (auto > 1)
			install();
		else
			showNotification(
				l10n.message,
				[
					{
						label: l10n.update,
						accessKey: l10n.updateKey,
						callback: install,
						primary: true,
					},
					{
						label: l10n.download,
						accessKey: l10n.downloadKey,
						callback: showChangelog,
					},
					{
						label: l10n.later,
						accessKey: l10n.laterKey,
						callback: () => Services.prefs.setIntPref(
							prefBranchStr + "checkUpdate",
							Date.now() / 1000 - (Math.max(prefs.checkUpdateFrequency, 1) - 1) * 24 * 60 * 60,
						),
					},
				],
				"chrome://browser/skin/update-badge.svg",
			);

		async function showNotification(label, buttons, icon, color) {
			if (icon)
				await new Promise(rs => Object.assign(
					new Image(),
					{
						src: icon,
						onload: rs,
						onerror: () => { icon = null; rs(); },
					},
				));
			let box = await gNotificationBox.appendNotification(
				"script-update",
				{
					label,
					priority: gNotificationBox.PRIORITY_INFO_HIGH,
				},
				buttons,
				true,
			);
			if (icon) {
				let node = box.shadowRoot.querySelector(".icon");
				node.src = icon;
				Object.assign(node.style, {
					fill: color,
					color,
				});
				node.style.setProperty("--message-bar-icon-url", `url(${icon})`);
			}
		}

		function install() {
			let file;
			try {
				/*global FileUtils, NetUtil*/
				file =
					NetUtil.newChannel({
						uri: Services.io.newURI(localFileURI),
						loadUsingSystemPrincipal: true,
					}).URI.QueryInterface(Ci.nsIFileURL).file;
				let converter = Cc["@mozilla.org/intl/converter-output-stream;1"]
					.createInstance(Ci.nsIConverterOutputStream);
				converter.init(
					FileUtils.openFileOutputStream(
						file,
						FileUtils.MODE_WRONLY | FileUtils.MODE_TRUNCATE,
					),
					"UTF-8",
				);
				converter.writeString(remoteScript);
				converter.close();

				if (auto < 3)
					//Delay a bit to make the installation feel like it's actually running
					setTimeout(() => showNotification(
						l10n.done,
						[
							{
								label: l10n.changelog,
								accessKey: l10n.changelogKey,
								callback: showChangelog,
								primary: true,
							},
							{
								label: l10n.finished,
								accessKey: l10n.finishedKey,
								callback: () => {},
							},
						],
						"chrome://browser/skin/migration/success.svg",
						"var(--panel-banner-item-update-supported-bgcolor)",
					), 500);
			} catch (e) {
				Services.prompt.alert(window, l10n.title, [l10n.error, file?.path || localFileURI, e.message].join("\n\n"));
				return true;
			}
		}

		function showChangelog() {
			openURL(homeURL + l10n.link);
		}
	})();
}

let docEle = document.documentElement;
let rtl = window.getComputedStyle(docEle).direction == "rtl";
let create = (tagName, parent, props = {}, insertPoint = null) =>
	Object.assign(parent.insertBefore(document.createXULElement(tagName), insertPoint), props);
let createHTML = (tagName, parent, props = {}, insertPoint = null) =>
	Object.assign(parent.insertBefore(document.createElement(tagName), insertPoint), props);
let $ = (selector, scope = document) => scope.querySelector(selector);
let formatRange = (selection, textNode, start, end) => {
	let range = document.createRange();
	range.setStart(textNode, start);
	range.setEnd(textNode, end);
	selection.addRange(range);
};

let urlbar = $("#urlbar");
let urlbarInput = $("#urlbar-input");
let container = $("#urlbar .urlbar-input-box");
let insertPoint = urlbarInput.nextSibling;

/* Create Canvas for Text Measurement */
const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");
let cachedFont = null;
const measure = text => ctx.measureText(text).width;

/*
 * Shorten a title to a width: after the last whole word that fits, then "…".
 * After a complete sentence there is no "…". A "." that may belong to the word
 * ("Dr.", "Vol. 3.") is not a good place to stop, so the cut goes before that
 * word. If all this would leave more than half of the room empty, cut anywhere.
 */
const TITLE_MAX_LENGTH = 60;
// Not left hanging before the "…".
const LOOSE_CHARS = " -–—|·•:,;.…/&+([{<«“‘\"'、。・：｜（「،؛";
const SENTENCE_ENDS = "!?。！？؟۔।";
const CLOSERS = ")]}\"'”’»」』）";
const OPENERS = "([{\"'“‘«¿¡";
// Other words of up to 3 letters are taken for abbreviations when a "." follows.
const SHORT_WORDS = new Set(`it me us you him her he she we i go up so do be is am are was has had
	did can not now new old out off in on at by to of as if too all any one
	two ten way day man men end yes try see say get got let put run ran set win
	won bad big hot own few why how who its ago far fun job lot sun war car dog
	cat eat ate buy pay die kid boy god air age sky sea sad mad red ok bed bug
	ini itu aku dia kau ada apa ya mau`.split(/\s+/));
const LONG_ABBREVIATIONS = new Set("prof capt approx dept feat corp bros blvd figs vols sept messrs".split(" "));
const graphemes = new Intl.Segmenter();

/* Does the "." after this word belong to it? "Dr.", "U.S.", "3.", "v1.2." */
function isAbbreviation(word) {
	let lower = word.toLowerCase();
	if (SHORT_WORDS.has(lower)) return false;
	return LONG_ABBREVIATIONS.has(lower) || /^[v#]?[\d.,]*$/.test(word) ||
		word.split(".").every(part => [...part].length <= 3);
}

/* "sentence", "short" (ends with an abbreviation or a number) or "cut" */
function getEndKind(text) {
	while (text && CLOSERS.includes(text.at(-1))) text = text.slice(0, -1);
	if (text.length < 2) return "cut";
	if (SENTENCE_ENDS.includes(text.at(-1))) return "sentence";
	if (!text.endsWith(".")) return "cut";
	text = text.slice(0, -1);
	if (text.endsWith(".")) return text.length > 2 ? "sentence" : "cut"; // the title's own "..."
	if (CLOSERS.includes(text.at(-1))) return "sentence";
	let word = text.slice(text.lastIndexOf(" ") + 1);
	while (word && OPENERS.includes(word[0])) word = word.slice(1);
	if (!word) return "cut";
	return isAbbreviation(word) ? "short" : "sentence";
}

function cleanEnd(text) {
	let kind = "cut";
	while (text) {
		let current = getEndKind(text);
		if (current != "cut") kind = current;
		if (current == "sentence" || !LOOSE_CHARS.includes(text.at(-1))) break;
		text = text.slice(0, -1);
	}
	return {text, kind};
}

function cutAnywhere(text, room) {
	if (measure(text) <= room) return text;
	let shown = "";
	for (let {segment} of graphemes.segment(text)) {
		if (measure(shown + segment + "…") > room) break;
		shown += segment;
	}
	return shown.trimEnd() + "…";
}

function cutTitle(title, room) {
	if (measure(title) <= room) return title;
	let best, last;
	for (let i = title.indexOf(" "); i >= 0; i = title.indexOf(" ", i + 1)) {
		let {text, kind} = cleanEnd(title.slice(0, i));
		if (measure(text) > room) break;
		let shown = kind == "sentence" ? text : text + "…";
		let width = measure(shown);
		if (width > room) continue; // a sentence a little further on needs no "…" and may still fit
		last = {shown, width};
		if (kind != "short") best = last;
	}
	return [best, last].find(cut => cut?.width >= room / 2)?.shown ?? cutAnywhere(title, room);
}

/* title and url */
let pageTitle = createHTML("input", container, {
	id: "urlbar-pagetitle",
	readOnly: true,
}, insertPoint);

let pageURL = createHTML("input", container, {
	id: "urlbar-pageurl",
	readOnly: true,
}, insertPoint);

/* Favicon */
let pageFavicon = createHTML("img", container, {
	id: "urlbar-pagetitle-favicon",
}, insertPoint);

{
	let handler = {
		handleEvent: ({type, target}) => target.toggleAttribute("overflowed", type == "overflow"),
	};
	[pageTitle, pageURL].forEach(elt => ["overflow", "underflow"].forEach(evt => elt.addEventListener(evt, handler, true)));
}

/* tooltip */
let tooltip = create("tooltip", $("#mainPopupSet"), {
	id: "urlbar-tooltip",
});
tooltip.addEventListener("popupshowing", e => {
	if (urlbar.getAttribute("pageproxystate") == "invalid") {
		e.preventDefault();
		return;
	}
}, true);
container.tooltip = tooltip.id;

/* domain label */
let hostportBox = create("box", $("#identity-icon-box"), {
	id: "identity-icon-hostport-box",
	flex: 1,
	align: "center",
}, null);

let subdomainWrapper = create("box", hostportBox, {
	id: "identity-icon-subdomain-wrapper",
	flex: 1,
});

let subDomainLabel = create("label", subdomainWrapper, {
	id: "identity-icon-subdomain",
	flex: 1,
	className: "plain",
	crop: "center",
});

let domainLabel = create("label", hostportBox, {
	id: "identity-icon-domain",
	className: "plain",
	flex: 1,
	crop: "center",
});

let portLabel = create("label", hostportBox, {
	id: "identity-icon-port",
	className: "plain",
	flex: 1,
	crop: "end",
});

let trustIconContainer = $("#trust-icon-container");
if (trustIconContainer) {
	trustIconContainer.appendChild($("#identity-icon-hostport-box").cloneNode(true));
	/* global XULTextElement */
	let labelPD = Object.getOwnPropertyDescriptor(XULTextElement.prototype, "value");
	let newLabelPD = {
		get: function() {
			return labelPD.get.call(this);
		},
		set: function(v) {
			labelPD.set.call(this, v);
			(this._avatar ??= $("#" + this.id, trustIconContainer)).value = v;
		},
		configurable: true,
	};
	for (let n of [subDomainLabel, domainLabel, portLabel])
		Object.defineProperty(n, "value", newLabelPD);
}

let IIOService = Cc["@mozilla.org/network/io-service;1"].getService(Ci.nsIIOService);

/* Throttled updater to prevent UI jank */
let updateQueued = false;
const requestUpdate = () => {
	if (updateQueued) return;
	updateQueued = true;
	requestAnimationFrame(() => {
		PageTitle.updateURLBarPageTitleText();
		updateQueued = false;
	});
};

/* core logic for updating title text */
let PageTitle = window.PageTitle = {
	updateURLBarPageTitleText: (tab = gBrowser.selectedTab) => {
		let browser = tab.linkedBrowser;
		[pageTitle, pageURL, subDomainLabel, domainLabel, portLabel].forEach(elt => elt.value = "");

		let title = browser.contentTitle;
		let subURL = "";
		let subTitleSeperator = " - ";
		let baseDomain = "";
		let subDomain = "";
		let url = browser.currentURI.spec;
		let documentURL = browser.documentURI?.spec;

		let wrappedUrl = /(?:about:reader\?url=)(.+)/i.exec(url);
		if (wrappedUrl) try { url = decodeURIComponent(wrappedUrl[1]); } catch (e) {}

		try {
			if (title == url || /^about:((blank|home|newtab|privatebrowsing|sessionrestore|welcome(back)?)|(blocked|certerror|neterror)(\?.*)?)$/i.test(documentURL)) {
				title = null;
			} else {
				let protocol = url.match(/^[a-z\d.+-]+:(?=[^\d])?/);
				if (protocol && !["http:", "https:", "ftp:"].includes(protocol[0])) {
					domainLabel.value = protocol[0].replace(/:$/, "");
					subURL = (protocol != "view-source:" && prefs.showDomain) ? url.slice(protocol[0].length).replace(/^\/+/, "") : url;
				} else if (protocol) {
					let urlObj = IIOService.newURI(url, null, null).QueryInterface(Ci.nsIURL);
					let domain = urlObj.prePath.match(/^((?:[a-z]+:\/\/)?(?:[^/]+@)?)(.+?)(?::\d+)?(?:\/|$)/)[2];
					let path = urlObj.path || url.substr(urlObj.prePath.length);
					baseDomain = domain;

					if (domain[0] != "[") try {
						const IDNService = Cc["@mozilla.org/network/idn-service;1"].getService(Ci.nsIIDNService);
						if (prefs.showUnicodeDomain) domain = IDNService.convertACEtoUTF8(domain);
						baseDomain = Services.eTLD.getBaseDomainFromHost(domain);
						if (prefs.showUnicodeDomain && !domain.endsWith(baseDomain)) baseDomain = IDNService.convertACEtoUTF8(baseDomain);
					} catch (e) {}

					if (baseDomain != domain) subDomain = domain.slice(0, -baseDomain.length);
					let needToHide3W = prefs.hideWww && subDomain.toLowerCase() == "www.";

					if (prefs.showDomain) {
						subURL = path.replace(/^\//, "");
						portLabel.value = urlObj.port != -1 ? ":" + urlObj.port : "";
						domainLabel.value = baseDomain;
						subDomainLabel.value = needToHide3W ? "" : subDomain;
					} else if (path != "/") {
						subURL = path;
					}
				} else {
					subURL = url;
				}

				try { subURL = decodeURI(subURL); } catch (e) {}
				if (prefs.decodeHashAndSearch) try {
					subURL = subURL.replace(/\?[^#]+/, m => decodeURIComponent(m.replace(/\+/g, " ")))
								   .replace(/#.+/, m => decodeURIComponent(m.replace(/\.(?=[0-9a-f]{2})/ig, "%")));
				} catch (e) {}

				if (subURL) {
					subURL = subURL.charAt(0).toUpperCase() + subURL.slice(1);
					const whitelist = ["watch?v=", "login", "token="];
					if (!whitelist.some(t => subURL.toLowerCase().includes(t))) subURL = subURL.split("?")[0];
					subURL = subURL.split("&")[0];
					if (baseDomain === "reddit.com") {
						let rMatch = subURL.match(/comments\/[a-zA-Z0-9]+\//);
						if (rMatch) subURL = rMatch[0];
					}
				}

				let tabIcon = tab.image;
				if (!cachedFont) {
					let s = window.getComputedStyle(pageTitle);
					cachedFont = `${s.fontStyle} ${s.fontVariant} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
				}
				ctx.font = cachedFont;
				let barWidth = container.getBoundingClientRect().width;

				// Fit title and path into the bar. The text is centered, so the
				// favicon's space (4 + 24px) is needed on both sides. The title gets
				// what the path leaves free, but at least half. `title` itself stays
				// whole for the tooltip.
				let shownTitle = title;
				let shownPath = subURL;
				let room = barWidth - (tabIcon ? 56 : 0) - 2;
				let hasPath = subURL && prefs.showSubTitle && room >= 120; // too narrow for both: title only
				if (title) {
					let titleRoom = hasPath ? Math.max(room - measure(subTitleSeperator + subURL), room / 2) : room;
					if (title.length > TITLE_MAX_LENGTH)
						titleRoom = Math.min(titleRoom, measure(title.slice(0, TITLE_MAX_LENGTH)));
					shownTitle = cutTitle(title, titleRoom);
					if (hasPath)
						shownPath = cutAnywhere(subURL, room - measure(shownTitle + subTitleSeperator));
				}

				let finalURL = subURL || title;
				let finalTitle = hasPath ? (rtl ? shownPath + subTitleSeperator + shownTitle : shownTitle + subTitleSeperator + shownPath) : shownTitle;

				pageTitle.value = finalTitle;
				pageURL.value = finalURL;
				
				if (tabIcon && finalTitle) {
					pageFavicon.setAttribute("src", tabIcon);
					pageFavicon.style.display = "block";
					// STEP 2 CHANGE: dropped the nested requestAnimationFrame here.
					// ctx.measureText() is a Canvas measurement (uses cachedFont, not
					// pageTitle's live layout box), and container.getBoundingClientRect()
					// reads the *container's* box, which position:absolute #urlbar-pagetitle
					// is already excluded from - so neither read depends on a frame
					// settling after `pageTitle.value` was set above. Runs synchronously
					// now, landing in the same frame as the title/url update instead of
					// one frame later.
					let textWidth = measure(finalTitle);
					let leftPx = Math.max((barWidth / 2) - (textWidth / 2) - 24, 4);
					// STEP 3 CHANGE: publish the favicon's left offset as a CSS
					// custom property on pageTitle, so the text-fade mask (added
					// below in the stylesheet) can be anchored to wherever the
					// favicon actually sits, instead of a fixed guess.
					pageTitle.style.setProperty("--pagetitle-favicon-left", `${leftPx}px`);
					pageFavicon.style.left = `${leftPx}px`;
				} else {
					pageFavicon.style.display = "none";
					// No favicon: move the fade out of view, so the start of the title stays readable.
					pageTitle.style.setProperty("--pagetitle-favicon-left", "-26px");
				}

				tooltip.label = Array.from(new Set([title, url])).filter(v => v).join("\n");

				if (hasPath) {
					let tc = pageTitle.editor.selectionController;
					// The path is styled as secondary: everything but the shown title.
					let start = Math.min(rtl ? 0 : shownTitle.length, finalTitle.length);
					let end = Math.min(rtl ? finalTitle.length - shownTitle.length : finalTitle.length, finalTitle.length);
					if (end >= start) {
						formatRange(tc.getSelection(tc.SELECTION_URLSECONDARY), pageTitle.editor.rootElement.firstChild, start, end);
					}
				}
			}
		} catch(e) {
			title = null;
			pageFavicon.style.display = "none";
		}
		urlbar.toggleAttribute("nopagetitle", !title);
	},

	onTabSelect: () => requestUpdate(),

	// STEP 1 CHANGE:
	// Native replacement for the old tabsMutationObserver. Firefox already
	// dispatches "TabAttrModified" on the tab (bubbling up to tabContainer)
	// whenever label/busy/image/selected change - the exact set the old
	// MutationObserver was filtering for by hand. This only runs when the
	// *selected* tab's watched attributes change, instead of firing for
	// every attribute mutation on every tab in the window.
	onTabAttrModified: (event) => {
		if (event.target !== gBrowser.selectedTab) return;
		let changed = event.detail?.changed;
		if (changed && !["label", "busy", "image"].some(a => changed.includes(a))) return;
		requestUpdate();
	},

	updatePrefAttributes: () => {
		docEle.toggleAttribute("data-pageTitleShowDomain", prefs.showDomain);
		docEle.toggleAttribute("data-pageTitleHighlightIdentity", prefs.highlightIdentityBox);
		docEle.toggleAttribute("data-pageTitleShowUriOnHover", prefs.showUriOnHover);
	},
};

function setupTabContainer() {
	// STEP 1 CHANGE: replaced
	//   PageTitle.tabsMutationObserver.observe(gBrowser.tabContainer, {attributes: true, subtree: true});
	// with the native TabAttrModified event - see PageTitle.onTabAttrModified above.
	gBrowser.tabContainer.addEventListener("TabAttrModified", PageTitle.onTabAttrModified);
	gBrowser.tabContainer.addEventListener("TabSelect", PageTitle.onTabSelect, true);
	window.addEventListener("resize", () => { cachedFont = null; if (!urlbar.hasAttribute("focused")) requestUpdate(); });
	new ResizeObserver(() => { if (!urlbar.hasAttribute("focused")) requestUpdate(); }).observe(container);

	if (!gURLBar.__proto__.__PageTitleInit) {
		let orig = gURLBar.__proto__.setURI;
		gURLBar.__proto__.setURI = function() {
			let r = orig.apply(this, arguments);
			if ((this.ownerDocument?.defaultView ?? this.window)?.PageTitle) requestUpdate();
			return r;
		};
		gURLBar.__proto__.__PageTitleInit = true;
	}
}
if (gBrowser?._initialized) setupTabContainer();
else addEventListener("DOMContentLoaded", setupTabContainer, {once: true});

if (!AboutReaderParent.__PageTitleInit) {
	let orig = AboutReaderParent.toggleReaderMode;
	AboutReaderParent.toggleReaderMode = function(event) {
		event.target[DOCUMENT_GLOBAL].gBrowser.selectedTab.label += "\u200B";
		return orig.apply(this, arguments);
	};
	AboutReaderParent.__PageTitleInit = true;
}

let style = document.body.appendChild(document.createElement("style"));
style.innerHTML = /*css*/`
#identity-box { margin-inline-end: var(--urlbar-searchmodeswitcher-margin-inline-end, var(--identity-box-margin-inline)); }
#identity-box, #identity-icon-box, #trust-icon-container { max-width: none !important; }
#identity-icon-hostport-box { margin-inline-start: 4px; direction: ltr; }
#urlbar[focused] #identity-icon-hostport-box, #identity-box[pageproxystate=invalid] #identity-icon-hostport-box, #urlbar[nopagetitle] #identity-icon-hostport-box { display: none; }
:root:not([data-pageTitleShowDomain]) #identity-icon-hostport-box { display: none; }
#trust-icon-container:has(~ #identity-box.extensionPage) #identity-icon-hostport-box { visibility: collapse; }
#identity-icon-subdomain { text-align: end; opacity: .5; }
#identity-icon-port { opacity: .5; }
.urlbar-input-box { position: relative; }
:is(#urlbar-pagetitle, #urlbar-pageurl) { -moz-appearance: none !important; background: none !important; padding: 0 !important; margin: 0 !important; border: 0 !important; color: inherit; text-align: center !important; direction: ltr; width: 100%; position: absolute; left: 0; align-self: center; border-radius: 0 !important; pointer-events: none; }
:is(#urlbar-pagetitle, #urlbar-pageurl)[overflowed] { mask-image: linear-gradient(to left, transparent, black 1em); }
/* STEP 3 CHANGE: fade the title's leading edge out right where the favicon
   sits (--pagetitle-favicon-left is set in JS alongside pageFavicon.style.left),
   so a long title reads as sliding under the icon instead of stacking on top
   of or poking out past it. Falls back to 24px (the favicon's fixed inset)
   if the custom property hasn't been set yet on first paint. */
#urlbar-pagetitle { mask-image: linear-gradient(to right, transparent, transparent calc(var(--pagetitle-favicon-left, 24px) + 14px), black calc(var(--pagetitle-favicon-left, 24px) + 26px)); }
#urlbar-pagetitle[overflowed] { mask-image: linear-gradient(to right, transparent, transparent calc(var(--pagetitle-favicon-left, 24px) + 14px), black calc(var(--pagetitle-favicon-left, 24px) + 26px)), linear-gradient(to left, transparent, black 1em); mask-composite: intersect; }
#urlbar:is([focused], [pageproxystate=invalid]) #urlbar-pagetitle, #urlbar:not([pageproxystate=invalid]):not([focused]):not([nopagetitle]) #urlbar-input { opacity: 0; cursor: default; }
#urlbar:is([nopagetitle], [focused], [pageproxystate=invalid]) :is(#urlbar-pagetitle, #urlbar-pageurl) { visibility: hidden; }

/* Custom Hover & Favicon Styling */
#urlbar-pageurl { opacity: 0 !important; }
:root[data-pageTitleShowUriOnHover] #urlbar:not([pageproxystate=invalid]):not([focused]):not([nopagetitle]) .urlbar-input-box:hover #urlbar-input { opacity: 1 !important; }
:root[data-pageTitleShowUriOnHover] #urlbar:not([focused]):has(.urlbar-input-box:hover) #identity-icon-hostport-box { display: none !important; }
#urlbar #urlbar-input { text-align: center !important; }
#urlbar .urlbar-input-box:hover :is(#urlbar-pagetitle, #urlbar-input) { transition-delay: .2s !important; }
:root[data-pageTitleShowUriOnHover] #urlbar .urlbar-input-box:hover #urlbar-pagetitle { opacity: 0 !important; }
#urlbar-pagetitle-favicon { position: absolute; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; pointer-events: none; transition: opacity .1s ease-out, left 0.1s ease-out; z-index: 2; }
#urlbar:is([nopagetitle], [focused], [pageproxystate=invalid]) #urlbar-pagetitle-favicon { visibility: hidden; }
:root[data-pageTitleShowUriOnHover] #urlbar .urlbar-input-box:hover #urlbar-pagetitle-favicon { opacity: 0 !important; transition-delay: .2s !important; }

/* Identity Highlighting */
:root[data-pageTitleHighlightIdentity][data-pageTitleShowDomain] #urlbar:not(:is([nopagetitle], [pageproxystate=invalid])) :is(#identity-icon-box, #trust-icon-container:has(~ #identity-box:not(.extensionPage))) { background-color: var(--urlbar-box-background-color, var(--urlbar-box-bgcolor)); }
:root[data-pageTitleHighlightIdentity][data-pageTitleShowDomain] #urlbar:not(:is([nopagetitle], [pageproxystate=invalid])) :is(#identity-icon-box, #trust-icon-container:has(~ #identity-box:not(.extensionPage))):hover { background-color: var(--urlbar-box-background-color-hover, var(--urlbar-box-hover-bgcolor)); }
`;

PageTitle.updatePrefAttributes();
setTimeout(() => requestUpdate());

// STEP 1 CHANGE: removed the dead `setInterval(() => pageTitle.style.zIndex ^= 1, 100)`.
// It ran forever at 10x/sec and had no observable effect on layout/paint in testing.
// If you find it *was* masking a real stacking-context bug, flag it and we'll
// diagnose the actual z-index conflict instead of papering over it with a timer.

})()} catch(e) { console.error(e); }
