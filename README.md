# firefox-userchrome

Userchrome.js scripts for Firefox that I created or modified for my own use. Each modified script credits and links its original. Please report problems with these versions here, not to the original authors.

You need a userChrome.js loader. Put the script in the folder your loader reads (usually `chrome` in the profile folder), then restart Firefox.

| Script | Based on |
| --- | --- |
| [Page Title in URL Bar](#page-title-in-url-bar) | [Merci chao's script](https://github.com/Merci-chao/userChrome.js#page-title-in-url-bar), version 2026-12-09 |
| [Force Hide Vertical Tabs Scrollbar](#force-hide-vertical-tabs-scrollbar) | My own |

## Page Title in URL Bar

Shows the page title in the address bar. The original is by **Merci chao**; get it from [their repository](https://github.com/Merci-chao/userChrome.js) if you want the unmodified version.

📥 [Download](https://github.com/5192570/firefox-userchrome/raw/refs/heads/main/PageTitle@Merci.chao.uc.js) (right-click and save as). It replaces the original: the two cannot run together.

What is different:

- The title is centered, with the page's favicon beside it.
- Long titles are cut between words, or after a complete sentence, to fit the address bar (at most about 60 characters).
- A long path is shortened too, so that it never pushes the title under the favicon.
- The path after the title is shorter: most of the part after `?` is left out, and Reddit links are cut to the post id.
- Hovering shows Firefox's own address text, centered.
- The title updates only when the selected tab changes, not on every tab's changes.
- Updates come from this repository, not from the original.

### Settings

Open `about:config` and search for `extensions.PageTitle@Private.`. Changes apply to new windows.

| Name | What it does |
| --- | --- |
| `checkUpdate` | Look for new versions in this repository. `0` turns it off, `1` turns it on. Firefox then stores the time of the last check here. |
| `checkUpdateAutoApply` | `1` asks first, `2` updates and tells you, `3` updates silently. |
| `checkUpdateFrequency` | Days between checks, at least `1`. |
| `decodeHashAndSearch` | Decode the parts after `?` and `#`. |
| `hideWww` | Hide `www`. |
| `highlightIdentityBox` | Add a background behind the domain. |
| `showDomain` | Show the domain at the start of the address bar. |
| `showSubTitle` | Show the path after the title. |
| `showUnicodeDomain` | Show Unicode characters in domains. |
| `showUriOnHover` | Show the address while hovering. |

### Changelog: Page Title in URL Bar

**Version 2026-12-23-2**
- Long titles are cut after a whole word instead of in the middle of one. After a complete sentence there is no "…".
- The cut follows the real width of the address bar and leaves space for the favicon and the path. A path that is too long is shortened as well, and left out when the bar is very narrow.

**Version 2026-12-23-1**
- Renamed from "(Private)" to "(Modified)". Settings keep their prefix.

**Version 2026-12-23**
- First version here, based on upstream 2026-12-09. Tested with Firefox 161.
- The title no longer fades out at the start on pages without a favicon.

## Force Hide Vertical Tabs Scrollbar

Hides the scrollbars of the vertical tab list and of the pinned tabs above it. Both still scroll with the mouse wheel or touchpad.

📥 [Download](https://github.com/5192570/firefox-userchrome/raw/refs/heads/main/ForceHideTabScrollbar.uc.js) (right-click and save as). There are no settings, and it does not check for updates.

### Changelog: Force Hide Vertical Tabs Scrollbar

**Version 2026-12-23**
- First version here. Tested with Firefox 161.

## Branches

- `main`: the scripts I created or modified.
- `upstream`: unmodified copies of the originals, one commit per version, each linking to its source commit. New versions go there first, then get merged into `main`.

## License

[Mozilla Public License 2.0](LICENSE), for all scripts here. It is also the license of the Page Title original.
