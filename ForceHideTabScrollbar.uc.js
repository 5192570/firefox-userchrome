// ==UserScript==
// @name           Force Hide Vertical Tabs Scrollbar
// @description    Hides the scrollbars of the tab list and the pinned tabs. The tabs still scroll.
// @version        2026-12-23
// @author         5192570
// @homepageURL    https://github.com/5192570/firefox-userchrome#force-hide-vertical-tabs-scrollbar
// @license        MPL-2.0
// @include        main
// ==/UserScript==

/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

(function () {
  const TARGETS = ["tabbrowser-arrowscrollbox", "pinned-tabs-container"];

  // Firefox keeps the same scrollbox for the life of the window, also when
  // vertical tabs are switched on or off, so setting the style once is enough.
  function init() {
    for (const id of TARGETS) {
      const host = document.getElementById(id);
      const scrollbox = host?.shadowRoot?.querySelector("scrollbox");
      scrollbox?.style.setProperty("scrollbar-width", "none", "important");
    }
  }

  if (document.readyState === "complete") {
    init();
  } else {
    window.addEventListener("load", init, { once: true });
  }
})();
