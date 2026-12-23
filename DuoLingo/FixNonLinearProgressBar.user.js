// ==UserScript==
// @name         DuoLingo - Fix Non-Linear Progress Bar
// @description  Fixes misleading progress bars to be roughly linear, instead of slowing down near the end of the lesson.
// @version      2
// @license      MPL-2.0
// @namespace    https://chylex.com
// @homepageURL  https://github.com/chylex/Userscripts
// @supportURL   https://github.com/chylex/Userscripts/issues
// @include      https://www.duolingo.com/*
// @run-at       document-end
// @grant        none
// @noframes
// ==/UserScript==

function hookProgressBar() {
	const progressBar = document.querySelector("button[data-test='quit-button'] + [role='progressbar']");
	if (!progressBar) {
		return false;
	}
	
	if (progressBar.hasAttribute("data-progress-fix")) {
		return true;
	}
	
	progressBar.setAttribute("data-progress-fix", "");
	
	const observer = new MutationObserver(() => {
		const oldValueStr = progressBar.style.getPropertyValue("--__internal__progress-bar-value");
		
		if (progressBar.getAttribute("data-progress-current") === oldValueStr) {
			return;
		}
		
		const oldValue = parseFloat(oldValueStr);
		const newValue = (100 * oldValue) / (200 - oldValue);
		
		const newValueStr = newValue + "%";
		progressBar.setAttribute("data-progress-current", newValueStr);
		progressBar.style.setProperty("--__internal__progress-bar-value", newValueStr);
	});
	
	observer.observe(progressBar, { attributes: true, attributeFilter: ["style"] });
	return true;
}

let hookTimer = -1;
let hookAttempts = 0;

function startProgressBarHook() {
	if (hookTimer !== -1) {
		return;
	}
	
	hookAttempts = 0;
	hookTimer = window.setInterval(() => {
		if (hookProgressBar() || ++hookAttempts > 25) {
			window.clearInterval(hookTimer);
			hookTimer = -1;
		}
	}, 500);
}

function checkUrl() {
	const path = location.pathname;
	
	if (path.includes("/legendary/")) {
		return;
	}
	
	if (path.startsWith("/lesson") || path === "/practice-hub/unit-rewind" || path === "/practice-hub/target-practice" || path === "/mistakes-review") {
		startProgressBarHook();
	}
}

const history = window.history;
const oldPushState = history.pushState;

history.pushState = function() {
	oldPushState.apply(history, arguments);
	checkUrl();
};

checkUrl();
