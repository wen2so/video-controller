// ==UserScript==
// @name         video_controller(视频精确控制面板)
// @namespace    http://tampermonkey.net/
// @version      3.18
// @description  液态玻璃风格移动端网页视频控制面板；兼容 Android 与 iOS/iPadOS
// @author       wen2so
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @license      MIT
// ==/UserScript==


(function () {
  "use strict";

  if (window.__cvcActive) return;
  window.__cvcActive = true;

  const STATE_KEY = "cvc_panel_visible";
  const POS_KEY = "cvc_toggle_pos";
  const THEME_KEY = "cvc_theme_mode";
  const SKIP_STEP_KEY = "cvc_skip_step";
  const SKIP_STEPS = [5, 30, 60];
  const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3];
  const IS_TOP = window.top === window.self;
  if (!IS_TOP) {
    initFrameAgent();
    return;
  }

  const uaData = navigator.userAgentData || {};
  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.platform) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
    (!!uaData.mobile && /Mac|iPhone|iPad/i.test(uaData.platform || ""));

  const lucideIcons = {
    clapperboard: `<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
      <path d="m6.2 5.3 3.1 3.9" /><path d="m12.4 3.4 3.1 4" /><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />`,
    "chevron-down": `<path d="m6 9 6 6 6-6" />`,
    "chevrons-left": `<path d="m11 17-5-5 5-5" /><path d="m18 17-5-5 5-5" />`,
    "chevrons-right": `<path d="m6 17 5-5-5-5" /><path d="m13 17 5-5-5-5" />`,
    gauge: `<path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" />`,
    clock: `<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />`,
    timer: `<path d="M10 2h4" /><path d="M12 14v-4" /><circle cx="12" cy="14" r="8" />`,
    pencil: `<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <path d="m15 5 4 4" />`,
    "pencil-off": `<path d="m10 10-6.157 6.162a2 2 0 0 0-.5.833l-1.322 4.36a.5.5 0 0 0 .622.624l4.358-1.323a2 2 0 0 0 .83-.5L14 13.982" />
      <path d="m12.829 7.172 4.359-4.346a1 1 0 1 1 3.986 3.986l-4.353 4.353" />
      <path d="m15 5 4 4" /><path d="m2 2 20 20" />`,
    sun: `<circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />`,
    moon: `<path d="M20.9 14.7A8.8 8.8 0 0 1 9.3 3.1 9.1 9.1 0 1 0 20.9 14.7Z" />`,
    ellipsis: `<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />`,
    "lock-open": `<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" />`,
    lock: `<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />`,
    maximize: `<path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />`,
    minimize: `<path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" />
      <path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" />`,
    "arrow-right": `<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />`,
  };
  const icon = (name, state = "") => `
    <svg class="cvc-icon ${state}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
      aria-hidden="true" focusable="false">${lucideIcons[name]}</svg>`;

  // --- 1. 注入 CSS 样式 ---
  const oldStyle = document.getElementById("cvc-style");
  if (oldStyle) oldStyle.remove();
  const style = document.createElement("style");
  style.id = "cvc-style";
  style.textContent = `
    #custom-video-ctrl {
      color-scheme: dark;
      --cvc-icon-size: 16px;
      --cvc-text-size: 16px;
      --cvc-glass-tint: rgba(14, 18, 28, 0.55);
      --cvc-glass-base: #1d2330;
      --cvc-glass-edge: rgba(18, 24, 36, 0.27);
      --cvc-glass-backdrop: saturate(118%) brightness(0.84);
      --cvc-glass-rim: rgba(232, 243, 255, 0.31);
      --cvc-glass-sheen: rgba(235, 246, 255, 0.34);
      --cvc-glass-shade: rgba(5, 10, 19, 0.25);
      --cvc-glass-spot: rgba(235, 246, 255, 0.23);
      --cvc-shadow: 0 12px 32px rgba(5, 10, 20, 0.32), 0 2px 7px rgba(5, 10, 20, 0.24);
      --cvc-text: #f8faff;
      --cvc-btn-border: rgba(232, 243, 255, 0.16);
      --cvc-btn-hover: rgba(232, 243, 255, 0.11);
      --cvc-btn-selected: rgba(232, 243, 255, 0.12);
      --cvc-input-bg: rgba(5, 10, 19, 0.17);
    }
    #custom-video-ctrl.cvc-light {
      color-scheme: light;
      --cvc-glass-tint: rgba(249, 250, 255, 0.55);
      --cvc-glass-base: #f2f5fa;
      --cvc-glass-edge: rgba(247, 250, 255, 0.18);
      --cvc-glass-backdrop: saturate(112%);
      --cvc-glass-rim: rgba(255, 255, 255, 0.72);
      --cvc-glass-sheen: rgba(255, 255, 255, 0.80);
      --cvc-glass-shade: rgba(29, 46, 72, 0.10);
      --cvc-glass-spot: rgba(255, 255, 255, 0.68);
      --cvc-shadow: 0 12px 30px rgba(24, 39, 64, 0.23), 0 2px 7px rgba(24, 39, 64, 0.15);
      --cvc-text: #151923;
      --cvc-btn-border: rgba(27, 52, 87, 0.16);
      --cvc-btn-hover: rgba(255, 255, 255, 0.46);
      --cvc-btn-selected: rgba(255, 255, 255, 0.28);
      --cvc-input-bg: rgba(255, 255, 255, 0.36);
    }

    #custom-video-ctrl {
      position: fixed;
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      left: 50%;
      transform: translateX(-50%);
      width: min(438px, calc(100% - 24px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
      box-sizing: border-box;
      padding: 7px 6px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      z-index: 2147483647;
      background: transparent;
      border: 0;
      border-radius: 33px;
      color: var(--cvc-text);
      font: var(--cvc-text-size)/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-variant-numeric: tabular-nums;
      -webkit-text-size-adjust: 100%;
      -webkit-user-select: none;
      user-select: none;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    #custom-video-ctrl.cvc-host { padding: 0; pointer-events: none; }
    #custom-video-ctrl > iframe.cvc-controls-frame {
      display: block;
      width: 100%;
      height: 0;
      border: 0;
      border-radius: inherit;
      background: transparent;
      pointer-events: auto;
    }
    #custom-video-ctrl .cvc-glass {
      position: absolute;
      z-index: -1;
      inset: 0;
      overflow: hidden;
      border-radius: inherit;
      background-color: var(--cvc-glass-base);
      box-shadow: var(--cvc-shadow);
      pointer-events: none;
    }
    #custom-video-ctrl .cvc-glass::before, #custom-video-ctrl .cvc-glass::after {
      content: "";
      position: absolute;
      box-sizing: border-box;
      border-radius: inherit;
    }
    /* Clear 保留玻璃中心的画面细节，边缘有轻微的柔化与高光。 */
    #custom-video-ctrl .cvc-glass::before {
      inset: 0;
      padding: 5px;
      background-image: radial-gradient(ellipse at 8% 0%, var(--cvc-glass-sheen), transparent 52%),
        radial-gradient(ellipse at 93% 105%, var(--cvc-glass-rim), transparent 48%);
      box-shadow: inset 0 0 0 1px var(--cvc-glass-rim), inset 0 -2px 5px var(--cvc-glass-shade);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
    }
    #custom-video-ctrl .cvc-glass::after {
      inset: 3px;
      background-image: linear-gradient(170deg, transparent 50%, var(--cvc-glass-shade));
    }
    #custom-video-ctrl .cvc-glass-filter { position: absolute; }
    #custom-video-ctrl .cvc-glass-refracting:not(.cvc-glass-morphing) {
      --cvc-glass-effect: url(#cvc-glass-refraction) var(--cvc-glass-backdrop);
    }
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      #custom-video-ctrl .cvc-glass { background-color: transparent; }
      #custom-video-ctrl .cvc-glass::before {
        background-color: var(--cvc-glass-edge);
        -webkit-backdrop-filter: blur(1px) saturate(170%) brightness(1.08);
        backdrop-filter: blur(1px) saturate(170%) brightness(1.08);
      }
      #custom-video-ctrl .cvc-glass::after {
        background-color: var(--cvc-glass-tint);
        -webkit-backdrop-filter: var(--cvc-glass-backdrop);
        backdrop-filter: var(--cvc-glass-effect, var(--cvc-glass-backdrop));
      }
    }
    @media (prefers-reduced-transparency: reduce) {
      #custom-video-ctrl .cvc-glass { background-color: var(--cvc-glass-base); }
      #custom-video-ctrl .cvc-glass::before, #custom-video-ctrl .cvc-glass::after {
        background-color: transparent;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
    }
    #custom-video-ctrl .cvc-glass-light {
      position: absolute;
      z-index: 1;
      top: 0;
      left: 0;
      width: 174px;
      height: 116px;
      background: radial-gradient(ellipse, var(--cvc-glass-spot), transparent 69%);
      transform: translate3d(calc(var(--cvc-light-x, 0px) - 50%), calc(var(--cvc-light-y, 0px) - 50%), 0);
      opacity: 0;
    }
    #custom-video-ctrl *, #custom-video-ctrl *::before { box-sizing: border-box; }
    #custom-video-ctrl [hidden],
    #custom-video-ctrl.hidden .cvc-toolbar > :not(#cvc-toggle) { display: none !important; }
    #custom-video-ctrl .cvc-toolbar {
      order: 1;
      display: grid;
      grid-template-columns: 44px repeat(3, minmax(44px, 1fr)) minmax(72px, 1.25fr) 44px;
      gap: 4px;
    }
    #custom-video-ctrl button, #custom-video-ctrl input {
      appearance: auto;
      box-sizing: border-box;
      position: static;
      margin: 0;
      min-width: 0;
      min-height: 44px;
      padding: 4px;
      border: 1px solid transparent;
      border-radius: 22px;
      background: transparent;
      color: var(--cvc-text);
      font: inherit;
      font-variant-numeric: inherit;
    }
    #custom-video-ctrl button {
      cursor: pointer;
      white-space: nowrap;
      touch-action: manipulation;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
    }
    #custom-video-ctrl .cvc-icon {
      display: block;
      flex: none;
      width: var(--cvc-icon-size);
      height: var(--cvc-icon-size);
      pointer-events: none;
    }
    #custom-video-ctrl .cvc-icon-active,
    #custom-video-ctrl [aria-expanded="true"] > .cvc-icon-default,
    #custom-video-ctrl [aria-pressed="true"] > .cvc-icon-default { display: none; }
    #custom-video-ctrl [aria-expanded="true"] > .cvc-icon-active,
    #custom-video-ctrl [aria-pressed="true"] > .cvc-icon-active { display: block; }
    @media (hover: hover) {
      #custom-video-ctrl button:hover { background-color: var(--cvc-btn-hover); }
    }
    #custom-video-ctrl button:active { background-color: var(--cvc-btn-hover); }
    @media (prefers-reduced-motion: no-preference) {
      #custom-video-ctrl .cvc-glass-light { transition: opacity 270ms ease-out; }
      #custom-video-ctrl .cvc-glass-lit .cvc-glass-light { opacity: 1; transition-duration: 100ms; }
      #custom-video-ctrl button {
        transition: background-color 140ms ease, transform 180ms cubic-bezier(0.2, 0.8, 0.25, 1);
      }
      #custom-video-ctrl button:active { transform: scale(0.92); }
      #custom-video-ctrl:not(.hidden) .cvc-toolbar > :not(#cvc-toggle) {
        animation: cvc-controls-in 250ms ease-out both;
      }
      @keyframes cvc-controls-in {
        0%, 18% { opacity: 0; }
        100% { opacity: 1; }
      }
      #custom-video-ctrl .cvc-drawer:not([hidden]) {
        animation: cvc-drawer-in 260ms cubic-bezier(0.2, 0.8, 0.25, 1) both;
      }
      @keyframes cvc-drawer-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    }
    #custom-video-ctrl :focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
    #custom-video-ctrl [data-skip],
    #custom-video-ctrl #cvc-skip-step,
    #custom-video-ctrl #cvc-speed,
    #custom-video-ctrl #cvc-time-display {
      flex-direction: column;
      padding-inline: 1px;
    }
    #custom-video-ctrl [data-skip] { -webkit-touch-callout: none; }
    #custom-video-ctrl .cvc-speed-value,
    #custom-video-ctrl .cvc-current {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #custom-video-ctrl .cvc-duration {
      grid-column: 1 / -1;
      text-align: center;
      opacity: 0.8;
    }
    #custom-video-ctrl .cvc-drawer {
      display: grid;
      gap: 4px;
      margin: 0;
      padding: 0 0 5px;
      border: 0;
      border-bottom: 1px solid var(--cvc-btn-border);
    }
    #custom-video-ctrl .cvc-speed-options {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      font-variant-numeric: tabular-nums;
    }
    #custom-video-ctrl .cvc-site-rate { grid-column: 1 / -1; }
    #custom-video-ctrl .cvc-more { grid-template-columns: minmax(0, 1fr) repeat(3, 44px); align-items: center; }
    #custom-video-ctrl #cvc-theme {
      justify-self: start;
      width: 44px;
      -webkit-touch-callout: none;
    }
    #custom-video-ctrl.cvc-light #cvc-theme .cvc-icon-sun,
    #custom-video-ctrl:not(.cvc-light) #cvc-theme .cvc-icon-moon { display: none; }
    #custom-video-ctrl .cvc-toolbar button[aria-controls][aria-expanded="true"] {
      background-color: var(--cvc-btn-selected);
      border-color: var(--cvc-btn-border);
    }
    #custom-video-ctrl button[aria-pressed="true"] {
      background-color: var(--cvc-btn-selected);
      box-shadow: inset 0 0 0 1px currentColor;
    }
    #custom-video-ctrl .cvc-seek { grid-template-columns: 44px minmax(0, 1fr) 44px; }
    #custom-video-ctrl .cvc-time-parts {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1.4fr);
      align-items: center;
      gap: 3px;
      direction: ltr;
    }
    #custom-video-ctrl .cvc-time-field { position: relative; min-width: 0; }
    #custom-video-ctrl .cvc-time-field input {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      padding-inline: 6px 23px;
      background: var(--cvc-input-bg);
      border-color: var(--cvc-btn-border);
      -webkit-user-select: text;
      user-select: text;
    }
    #custom-video-ctrl .cvc-time-field input::placeholder { color: inherit; opacity: 0.72; }
    #custom-video-ctrl .cvc-time-unit {
      position: absolute;
      inset-inline-end: 5px;
      top: 50%;
      transform: translateY(-50%);
      pointer-events: none;
    }
    #custom-video-ctrl .cvc-hint {
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      width: max-content;
      max-width: min(90vw, 360px);
      padding: 8px 12px;
      border: 1px solid var(--cvc-glass-rim);
      border-radius: 16px;
      background-color: var(--cvc-glass-base);
      background-image: linear-gradient(154deg, var(--cvc-glass-edge), transparent 60%);
      box-shadow: var(--cvc-shadow);
      color: var(--cvc-text);
      text-align: center;
      pointer-events: none;
    }
    @supports ((backdrop-filter: saturate(1)) or (-webkit-backdrop-filter: saturate(1))) {
      #custom-video-ctrl .cvc-hint {
        background-color: var(--cvc-glass-tint);
        -webkit-backdrop-filter: var(--cvc-glass-backdrop);
        backdrop-filter: var(--cvc-glass-backdrop);
      }
    }
    @media (prefers-reduced-transparency: reduce) {
      #custom-video-ctrl .cvc-hint {
        background-color: var(--cvc-glass-base);
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
      }
    }
    #custom-video-ctrl .cvc-hint:empty { display: none; }
    #custom-video-ctrl #cvc-hint {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    #custom-video-ctrl.hidden {
      display: flex !important;
      visibility: visible;
      opacity: 1;
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 22px;
    }
    #custom-video-ctrl.hidden .cvc-toolbar { display: flex; }
    #custom-video-ctrl.hidden #cvc-toggle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      touch-action: none;
      pointer-events: auto;
      cursor: grab;
    }
    @media (max-width: 359px) {
      #custom-video-ctrl.cvc-host:not(.hidden) {
        width: calc(100% - 8px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px));
      }
    }
    html.cvc-controls-document, html.cvc-controls-document body {
      margin: 0;
      overflow: hidden;
      overscroll-behavior: none;
      background: transparent;
    }
    #custom-video-ctrl.cvc-controls {
      position: relative;
      inset: auto;
      transform: none;
      width: 100%;
    }
    #custom-video-ctrl.cvc-compact:not(.hidden) { padding: 4px; }
    #custom-video-ctrl.cvc-compact .cvc-toolbar { column-gap: 2px; }
    #custom-video-ctrl.cvc-two-rows .cvc-toolbar {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 2px;
    }
    html.cvc-web-full, html.cvc-web-full body { overflow: hidden !important; }
    .cvc-web-stage {
      position: fixed !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      max-width: none !important;
      max-height: none !important;
      margin: 0 !important;
      padding: 0 !important;
      transform: none !important;
      z-index: 2147483646 !important;
      background: #000 !important;
    }
    .cvc-web-media {
      width: 100% !important;
      height: 100% !important;
      max-width: none !important;
      max-height: none !important;
      object-fit: contain !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  // --- 2. 构建面板 DOM ---
  const oldController = document.getElementById("custom-video-ctrl");
  if (oldController) oldController.remove();
  const controller = document.createElement("div");
  controller.id = "custom-video-ctrl";
  controller.className = "cvc-host hidden";
  controller.innerHTML = `
    <div class="cvc-glass" aria-hidden="true">
      <svg class="cvc-glass-filter" width="0" height="0" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <defs>
          <filter id="cvc-glass-refraction" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
            <feFlood flood-color="#808000" result="neutral" />
            <feImage class="cvc-glass-map" x="0" y="0" preserveAspectRatio="none" result="map" />
            <feComposite in="map" in2="neutral" operator="over" result="vectors" />
            <feDisplacementMap in="SourceGraphic" in2="vectors" scale="20" xChannelSelector="R" yChannelSelector="G" result="refracted" />
            <feColorMatrix in="vectors" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 .38 0 0" result="edgeMask" />
            <feColorMatrix in="refracted" type="saturate" values="1.55" result="edgeColors" />
            <feComposite in="edgeColors" in2="edgeMask" operator="in" result="edgeLight" />
            <feBlend in="edgeLight" in2="refracted" mode="normal" />
          </filter>
        </defs>
      </svg>
      <span class="cvc-glass-light"></span>
    </div>
    <div class="cvc-hint" aria-hidden="true"></div>
  `;

  const controlsFrame = document.createElement("iframe");
  controlsFrame.className = "cvc-controls-frame";
  controlsFrame.title = "视频控制面板";
  controller.appendChild(controlsFrame);

  const controls = document.createElement("div");
  controls.id = controller.id;
  controls.className = "cvc-controls hidden";
  controls.innerHTML = `
    <div class="cvc-toolbar" role="group" aria-label="视频控制">
      <button type="button" id="cvc-toggle" aria-expanded="false" aria-label="展开视频工具" title="展开视频工具">
        ${icon("clapperboard", "cvc-icon-default")}${icon("chevron-down", "cvc-icon-active")}
      </button>
      <button type="button" data-skip="-5" aria-label="后退 5 秒" title="后退 5 秒，长按设置跳转步长">
        ${icon("chevrons-left")}<span class="cvc-skip-step" aria-hidden="true">5s</span>
      </button>
      <button type="button" data-skip="5" aria-label="前进 5 秒" title="前进 5 秒，长按设置跳转步长">
        ${icon("chevrons-right")}<span class="cvc-skip-step" aria-hidden="true">5s</span>
      </button>
      <button type="button" id="cvc-speed" aria-expanded="false" aria-controls="cvc-speed-panel"
        aria-label="播放倍速，当前 1×" title="播放倍速，当前 1×">
        ${icon("gauge")}
        <span class="cvc-speed-value" aria-hidden="true">1×</span>
      </button>
      <button type="button" id="cvc-time-display" aria-expanded="false" aria-controls="cvc-seek-panel"
        aria-label="跳转到指定时间，当前 00:00" title="跳转到指定时间，当前 00:00">
        ${icon("clock")}
        <span class="cvc-current" aria-hidden="true">00:00</span>
      </button>
      <button type="button" id="cvc-more-btn" aria-expanded="false" aria-controls="cvc-more-panel"
        aria-label="更多视频控制" title="更多视频控制">${icon("ellipsis")}</button>
    </div>
    <div id="cvc-speed-panel" class="cvc-drawer cvc-speed-options" role="group" aria-label="播放倍速" hidden>
      ${PLAYBACK_RATES.map((rate) => `<button type="button" data-rate="${rate}"
        aria-pressed="${rate === 1}" aria-label="${rate} 倍速">${rate}×</button>`).join("")}
      <button type="button" class="cvc-site-rate" data-rate="" aria-pressed="false" hidden></button>
    </div>
    <div id="cvc-more-panel" class="cvc-drawer cvc-more" role="group" aria-label="更多视频控制" hidden>
      <button type="button" id="cvc-theme" aria-label="切换颜色模式" aria-keyshortcuts="Shift+Enter">
        ${icon("sun", "cvc-icon-sun")}${icon("moon", "cvc-icon-moon")}
      </button>
      <button type="button" id="cvc-skip-step" aria-label="跳转步长 5 秒，点击切换" title="跳转步长 5 秒，点击切换">
        ${icon("timer")}<span class="cvc-skip-step" aria-hidden="true">5s</span>
      </button>
      <button type="button" id="cvc-rate-lock" aria-pressed="false" aria-label="锁定倍速" title="锁定倍速">
        ${icon("lock-open", "cvc-icon-default")}${icon("lock", "cvc-icon-active")}
      </button>
      <button type="button" id="cvc-fullscreen" aria-pressed="false" aria-label="网页全屏" title="网页全屏">
        ${icon("maximize", "cvc-icon-default")}${icon("minimize", "cvc-icon-active")}
      </button>
    </div>
    <form id="cvc-seek-panel" class="cvc-drawer cvc-seek" aria-label="跳转到指定时间" novalidate hidden>
      <span class="cvc-duration" hidden></span>
      <button type="button" id="cvc-time-mode" aria-label="按总秒数输入" aria-pressed="false" title="切换到总秒数">
        ${icon("pencil", "cvc-icon-default")}${icon("pencil-off", "cvc-icon-active")}
      </button>
      <div class="cvc-time-parts" role="group" aria-label="时分秒">
        <label class="cvc-time-field">
          <input type="text" id="cvc-time-hours" aria-label="小时" aria-describedby="cvc-hint"
            inputmode="numeric" enterkeyhint="go" autocomplete="off" spellcheck="false">
          <span class="cvc-time-unit" aria-hidden="true">时</span>
        </label>
        <span aria-hidden="true">:</span>
        <label class="cvc-time-field">
          <input type="text" id="cvc-time-minutes" aria-label="分钟" aria-describedby="cvc-hint"
            inputmode="numeric" enterkeyhint="go" autocomplete="off" spellcheck="false">
          <span class="cvc-time-unit" aria-hidden="true">分</span>
        </label>
        <span aria-hidden="true">:</span>
        <label class="cvc-time-field">
          <input type="text" id="cvc-time-seconds" aria-label="秒钟" aria-describedby="cvc-hint"
            inputmode="decimal" enterkeyhint="go" autocomplete="off" spellcheck="false">
          <span class="cvc-time-unit" aria-hidden="true">秒</span>
        </label>
      </div>
      <label class="cvc-time-field cvc-time-total" hidden>
        <input type="text" id="cvc-time-input" aria-label="总秒数" aria-describedby="cvc-hint"
          placeholder="90 或 90.5" inputmode="decimal" enterkeyhint="go" autocomplete="off" spellcheck="false">
        <span class="cvc-time-unit" aria-hidden="true">秒</span>
      </label>
      <button type="submit" id="cvc-apply-btn" aria-label="跳转" title="跳转">${icon("arrow-right")}</button>
    </form>
    <div id="cvc-hint" role="status" aria-live="polite" aria-atomic="true"></div>
  `;

  const glass = controller.querySelector(".cvc-glass");
  const glassMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: no-preference)");
  const timeDisplay = controls.querySelector("#cvc-time-display");
  const currentTimeText = timeDisplay.querySelector(".cvc-current");
  const seekPanel = controls.querySelector("#cvc-seek-panel");
  const durationText = seekPanel.querySelector(".cvc-duration");
  const timeInput = controls.querySelector("#cvc-time-input");
  const timeHours = controls.querySelector("#cvc-time-hours");
  const timeMinutes = controls.querySelector("#cvc-time-minutes");
  const timeSeconds = controls.querySelector("#cvc-time-seconds");
  const timeMode = controls.querySelector("#cvc-time-mode");
  const timeParts = controls.querySelector(".cvc-time-parts");
  const timeTotal = controls.querySelector(".cvc-time-total");
  const timeInputs = [timeHours, timeMinutes, timeSeconds, timeInput];
  const skipButtons = controls.querySelectorAll("[data-skip]");
  const skipStepButton = controls.querySelector("#cvc-skip-step");
  const speedButton = controls.querySelector("#cvc-speed");
  const speedValue = speedButton.querySelector(".cvc-speed-value");
  const speedPanel = controls.querySelector("#cvc-speed-panel");
  const rateButtons = [...speedPanel.querySelectorAll("[data-rate]")];
  const siteRateButton = speedPanel.querySelector(".cvc-site-rate");
  const toggleBtn = controls.querySelector("#cvc-toggle");
  const moreBtn = controls.querySelector("#cvc-more-btn");
  const morePanel = controls.querySelector("#cvc-more-panel");
  const themeButton = controls.querySelector("#cvc-theme");
  const lockBtn = controls.querySelector("#cvc-rate-lock");
  const fullscreenBtn = controls.querySelector("#cvc-fullscreen");
  const hintEl = controls.querySelector("#cvc-hint");
  const visibleHint = controller.querySelector(".cvc-hint");
  const drawers = [
    { name: "speed", button: speedButton, panel: speedPanel },
    { name: "seek", button: timeDisplay, panel: seekPanel },
    { name: "more", button: moreBtn, panel: morePanel }
  ];

  const panelHasFocus = () => controls.ownerDocument.hasFocus() && controls.contains(controls.ownerDocument.activeElement);
  const resizeControlsFrame = () => {
    if (controlsFrame.contentDocument !== controls.ownerDocument) return;
    const height = Math.ceil(controls.getBoundingClientRect().height) + "px";
    if (controlsFrame.style.height !== height) controlsFrame.style.height = height;
  };
  const updateControlsLayout = () => {
    controls.classList.toggle("cvc-compact", window.innerWidth <= 359);
    controls.classList.toggle("cvc-two-rows", window.innerWidth <= 319);
    resizeControlsFrame();
  };
  const controlsSizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(resizeControlsFrame) : null;
  const controlListeners = [];
  const listenOnControl = (element, type, listener, options) => {
    controlListeners.push({ element, type, listener, options });
  };

  // 控件在单独的文档内接收输入，玻璃背景留在主页面。
  const mountControls = () => {
    const frameDocument = controlsFrame.contentDocument;
    if (!frameDocument?.body || controls.ownerDocument === frameDocument) return;
    frameDocument.documentElement.classList.add("cvc-controls-document");
    frameDocument.documentElement.lang = "zh-CN";
    frameDocument.head.appendChild(style.cloneNode(true));
    frameDocument.body.appendChild(controls);
    // 旧框架销毁时，浏览器会清除原有的控件监听。
    for (const { element, type, listener, options } of controlListeners) {
      element.addEventListener(type, listener, options);
    }
    frameDocument.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
    controlsSizeObserver?.disconnect();
    controlsSizeObserver?.observe(controls);
    updateControlsLayout();
  };
  controlsFrame.addEventListener("load", mountControls);

  // 参考 archisvaze/liquid-glass 的折射贴图。R/G 编码位移，B 编码斜对角高光。
  const makeGlassMap = (width, height, radius) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const pixels = context.createImageData(width, height);
    const data = pixels.data;
    const bevel = Math.min(13, radius * 0.52);
    const innerRadiusSquared = (radius - bevel) ** 2;
    const strength = Math.min(1, radius / 26) * 126;
    for (let y = 0; y < height; y++) {
      const dy = y + 0.5 - Math.min(Math.max(y + 0.5, radius), height - radius);
      for (let x = 0; x < width; x++) {
        const dx = x + 0.5 - Math.min(Math.max(x + 0.5, radius), width - radius);
        const index = (y * width + x) * 4;
        data[index] = data[index + 1] = 128;
        data[index + 3] = 255;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared <= innerRadiusSquared) continue;
        const distance = Math.sqrt(distanceSquared);
        const nx = dx / distance;
        const ny = dy / distance;
        const rim = (1 - Math.max(0, radius - distance) / bevel) ** 1.4;
        data[index] = Math.round(128 - nx * strength * rim);
        data[index + 1] = Math.round(128 - ny * strength * rim);
        data[index + 2] = Math.round(255 * rim * Math.abs(nx * 0.6 + ny * 0.8) ** 3);
      }
    }
    context.putImageData(pixels, 0, 0);
    try { return canvas.toDataURL("image/png"); } catch (e) { return null; }
  };

  const initGlassRefraction = () => {
    // WebKit 能解析 SVG 滤镜语法，实际背景合成仍使用 CSS 玻璃层。
    if (IS_IOS || !/(?:Chrome|Chromium)\//.test(navigator.userAgent) || typeof ResizeObserver !== "function" ||
        !window.CSS?.supports("backdrop-filter", "url(#cvc-glass-refraction)")) return;
    const map = glass.querySelector(".cvc-glass-map");
    const reduced = window.matchMedia?.("(prefers-reduced-transparency: reduce)");
    let lastGeometry = "";
    const refresh = () => {
      if (reduced?.matches || !controller.isConnected) return;
      const inset = parseFloat(getComputedStyle(glass, "::after").top);
      const width = Math.round(controller.clientWidth - inset * 2);
      const height = Math.round(controller.clientHeight - inset * 2);
      const radius = Math.min(width / 2, height / 2, parseFloat(getComputedStyle(controller).borderTopLeftRadius));
      const geometry = `${width}:${height}:${radius}`;
      if (!(radius > 1) || geometry === lastGeometry) return;
      const url = makeGlassMap(width, height, radius);
      if (!url) return;
      map.setAttribute("width", String(width));
      map.setAttribute("height", String(height));
      map.setAttribute("href", url);
      lastGeometry = geometry;
      glass.classList.add("cvc-glass-refracting");
    };
    new ResizeObserver(refresh).observe(controller);
    reduced?.addEventListener?.("change", refresh);
  };

  // --- 3. 存储层：同时写所有可用通道，读取按优先级回退 ---
  const Storage = {
    legacy: typeof GM_getValue === "function" && typeof GM_setValue === "function",
    modern: typeof GM !== "undefined" && !!GM && typeof GM.getValue === "function",
    lastWrite: null,
    MISSING: Symbol("cvc-missing"),

    readChannel(channel, key) {
      const MISSING = this.MISSING;
      if (channel === "legacy" && this.legacy) {
        try {
          const v = GM_getValue(key);
          return v === undefined ? MISSING : v;
        } catch (e) { return MISSING; }
      }
      if (channel === "local") {
        try {
          const raw = localStorage.getItem(key);
          if (raw === null) return MISSING;
          if (raw === "true") return true;
          if (raw === "false") return false;
          if (raw === "null") return null;
          if (raw.charAt(0) === "{" || raw.charAt(0) === "[") {
            try { return JSON.parse(raw); } catch (e) { return raw; }
          }
          return raw;
        } catch (e) { return MISSING; }
      }
      return MISSING;
    },

    async get(key, fallback) {
      const order = [this.lastWrite, "legacy", "modern", "local"].filter(Boolean);
      const seen = new Set();
      for (const channel of order) {
        if (seen.has(channel)) continue;
        seen.add(channel);
        if (channel === "modern") {
          if (!this.modern) continue;
          try {
            const v = await GM.getValue(key);
            if (v !== undefined) return v;
          } catch (e) { /* 继续尝试其他通道 */ }
          continue;
        }
        const v = this.readChannel(channel, key);
        if (v !== this.MISSING) return v;
      }
      return fallback;
    },

    async set(key, value) {
      const raw = value !== null && typeof value === "object" ? JSON.stringify(value) : String(value);
      if (this.legacy) {
        try { GM_setValue(key, value); this.lastWrite = "legacy"; } catch (e) { /* 继续尝试其他通道 */ }
      }
      if (this.modern) {
        try { await GM.setValue(key, value); this.lastWrite = "modern"; } catch (e) { /* 继续尝试其他通道 */ }
      }
      try { localStorage.setItem(key, raw); this.lastWrite = "local"; } catch (e) { /* 忽略存储失败 */ }
    }
  };

  let panelVisible = true;
  let stateLoaded = false;
  let userToggledBeforeLoad = false;
  let togglePos = null;
  let skipStep = SKIP_STEPS[0];
  let userChangedSkipStep = false;
  let skipStepWrite = Promise.resolve();

  const clampPos = (pos) => {
    const half = 22;
    const maxX = Math.max(half, (window.innerWidth || 0) - half);
    const maxY = Math.max(half, (window.innerHeight || 0) - half);
    return {
      x: Math.max(half, Math.min(pos.x, maxX)),
      y: Math.max(half, Math.min(pos.y, maxY))
    };
  };

  const applyTogglePos = () => {
    if (!togglePos || panelVisible) {
      controller.style.left = "";
      controller.style.top = "";
      controller.style.bottom = "";
      controller.style.transform = "";
      return;
    }
    const pos = clampPos(togglePos);
    controller.style.left = `${pos.x}px`;
    controller.style.top = `${pos.y}px`;
    controller.style.bottom = "auto";
    controller.style.transform = "translate(-50%, -50%)";
  };

  const setHintText = (text) => {
    hintEl.textContent = text;
    visibleHint.textContent = text;
  };
  const clearSeekError = () => {
    for (const input of timeInputs) input.removeAttribute("aria-invalid");
    setHintText("");
  };

  const setDrawer = (name) => {
    for (const drawer of drawers) {
      const open = drawer.name === name;
      drawer.panel.hidden = !open;
      drawer.button.setAttribute("aria-expanded", String(open));
    }
    clearSeekError();
    resizeControlsFrame();
  };

  let glassAnimation = null;
  const morphGlass = (update) => {
    if (!glassMotion?.matches || !glass.animate || !controller.isConnected) {
      update();
      return;
    }
    const from = glass.getBoundingClientRect();
    const fromRadius = getComputedStyle(glass).borderRadius;
    update();
    glassAnimation?.cancel();
    const to = glass.getBoundingClientRect();
    if (!from.width || !to.width || (from.width === to.width && from.height === to.height)) return;
    // 拖离底边的浮动按钮仍在原位收起，避免让玻璃横穿画面。
    if (Math.abs(from.bottom - to.bottom) > 1 || Math.abs(from.left + from.right - to.left - to.right) > 2) return;
    glassAnimation = glass.animate([
      { left: `${from.left - to.left}px`, top: `${from.top - to.top}px`,
        width: `${from.width}px`, height: `${from.height}px`, borderRadius: fromRadius },
      { left: "0px", top: "0px", width: `${to.width}px`, height: `${to.height}px`,
        borderRadius: getComputedStyle(glass).borderRadius }
    ], { duration: 270, easing: "cubic-bezier(0.18, 0.78, 0.24, 1)" });
    glass.classList.add("cvc-glass-morphing");
    const animation = glassAnimation;
    const onSettled = () => {
      if (glassAnimation === animation) glass.classList.remove("cvc-glass-morphing");
    };
    animation.finished.then(onSettled, onSettled);
  };

  const animateDrawer = (name) => morphGlass(() => setDrawer(name));

  const applyToUI = () => {
    controller.classList.toggle("hidden", !panelVisible);
    controls.classList.toggle("hidden", !panelVisible);
    toggleBtn.setAttribute("aria-expanded", String(panelVisible));
    toggleBtn.setAttribute("aria-label", panelVisible ? "收起视频工具" : "展开视频工具，可拖动调整位置");
    toggleBtn.title = panelVisible ? "收起视频工具" : "展开视频工具，可拖动调整位置";
    if (!panelVisible) setDrawer(null);
    else resizeControlsFrame();
    applyTogglePos();
  };

  const applySkipStep = (step) => {
    skipStep = step;
    for (const button of skipButtons) {
      const backward = Number(button.dataset.skip) < 0;
      button.dataset.skip = String(backward ? -step : step);
      const label = `${backward ? "后退" : "前进"} ${step} 秒`;
      button.setAttribute("aria-label", label);
      button.title = `${label}，长按设置跳转步长`;
      button.querySelector(".cvc-skip-step").textContent = `${step}s`;
    }
    const label = `跳转步长 ${step} 秒，点击切换`;
    skipStepButton.setAttribute("aria-label", label);
    skipStepButton.title = label;
    skipStepButton.querySelector(".cvc-skip-step").textContent = `${step}s`;
  };

  // 读取完成前保持 hidden，避免首帧闪现
  const initState = async () => {
    const [saved, pos, step] = await Promise.all([
      Storage.get(STATE_KEY, true),
      Storage.get(POS_KEY, null),
      Storage.get(SKIP_STEP_KEY, SKIP_STEPS[0])
    ]);
    stateLoaded = true;
    if (!userToggledBeforeLoad) panelVisible = saved !== false;
    if (pos && typeof pos.x === "number" && typeof pos.y === "number") togglePos = pos;
    if (!userChangedSkipStep && SKIP_STEPS.includes(Number(step))) applySkipStep(Number(step));
    applyToUI();
  };

  // --- 4. 主题：JS 只切 class，配色集中在 CSS ---
  const hslToRgb = (h, s, l) => {
    h = (((h % 360) + 360) % 360) / 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    if (s === 0) {
      const v = Math.round(l * 255);
      return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [
      Math.round(channel(h + 1 / 3) * 255),
      Math.round(channel(h) * 255),
      Math.round(channel(h - 1 / 3) * 255)
    ];
  };

  const parseColor = (str) => {
    if (!str) return [128, 128, 128];
    const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]+\s*([\d.]+)\s*[,\s]+\s*([\d.]+)/i);
    if (m) return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
    const hex = str.match(/#([0-9a-f]{3,8})\b/i);
    if (hex) {
      let h = hex[1];
      if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
      if (h.length >= 6) {
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      }
    }
    const hsl = str.match(/hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]+\s*([\d.]+)%?\s*[,\s]+\s*([\d.]+)%?/i);
    if (hsl) return hslToRgb(parseFloat(hsl[1]), parseFloat(hsl[2]), parseFloat(hsl[3]));
    return [128, 128, 128];
  };

  const isOpaqueBg = (bg) => {
    if (!bg || bg === "transparent") return false;
    if (bg.charAt(0) === "#" || /^hsla?\(/i.test(bg)) return true;
    const m = bg.match(/rgba?\(([^)]*)\)/i);
    if (!m) return false;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return false;
    if (parts.length < 4) return true;
    const aRaw = parts[3];
    const a = aRaw.indexOf("%") >= 0 ? parseFloat(aRaw) / 100 : parseFloat(aRaw);
    return a > 0.5;
  };

  const luminance = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  const detectBackgroundBrightness = () => {
    const htmlEl = document.documentElement;
    const body = document.body;

    if (
      (htmlEl && htmlEl.dataset.theme === "dark") ||
      (body && (body.classList.contains("dark") || body.classList.contains("dark-theme"))) ||
      (htmlEl && (htmlEl.classList.contains("dark") || htmlEl.classList.contains("dark-theme"))) ||
      (htmlEl && htmlEl.getAttribute("color-scheme") === "dark")
    ) return 0.15;

    for (const el of [body, htmlEl]) {
      if (!el) continue;
      const bg = getComputedStyle(el).backgroundColor;
      if (isOpaqueBg(bg)) {
        const [r, g, b] = parseColor(bg);
        return luminance(r, g, b);
      }
    }

    const candidates = document.querySelectorAll(
      "[style*='background-color'], [style*='background:'], .char-bg, .bg, .background, .bg-layer, " +
      "[class*='char-bg'], [class*='bg-layer'], [class*='background']"
    );
    const samples = [];
    for (const el of candidates) {
      if (el === controller || controller.contains(el)) continue;
      const bg = getComputedStyle(el).backgroundColor;
      if (!isOpaqueBg(bg)) continue;
      let rect = null;
      try { rect = el.getBoundingClientRect(); } catch (e) { /* 忽略 */ }
      const area = rect ? Math.max(0, rect.width * rect.height) : 0;
      if (area <= 0) continue;
      const [r, g, b] = parseColor(bg);
      samples.push({ lum: luminance(r, g, b), area });
    }
    if (samples.length) {
      samples.sort((a, b) => b.area - a.area);
      const top = samples.slice(0, 5);
      const total = top.reduce((sum, s) => sum + s.area, 0);
      return top.reduce((sum, s) => sum + s.lum * s.area, 0) / total;
    }

    if (body) {
      const bodyColor = getComputedStyle(body).color;
      const m = bodyColor && bodyColor.match(/rgba?\(\s*([\d.]+)\s*[,\s]+\s*([\d.]+)\s*[,\s]+\s*([\d.]+)/i);
      if (m) {
        const bodyLum = luminance(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
        if (bodyLum > 0.6) return 0.15;
        if (bodyLum < 0.4) return 0.85;
      }
    }

    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return 0.15;

    return 0.85;
  };

  let themeMode = "auto";
  let userChangedTheme = false;
  let themeWrite = Promise.resolve();
  let isLightTheme = null;
  let themeFrame = null;
  const applyTheme = () => {
    const light = themeMode === "light" || (themeMode === "auto" && detectBackgroundBrightness() >= 0.4);
    if (light === isLightTheme) return;
    isLightTheme = light;
    controller.classList.toggle("cvc-light", light);
    controls.classList.toggle("cvc-light", light);
    const label = light ? "切换到深色" : "切换到浅色";
    themeButton.setAttribute("aria-label", label);
    themeButton.title = `${label}，长按可恢复自动配色`;
  };

  const saveThemeMode = (mode) => {
    userChangedTheme = true;
    themeMode = mode;
    applyTheme();
    themeWrite = themeWrite.then(() => Storage.set(THEME_KEY, mode));
  };

  const initTheme = async () => {
    const saved = await Storage.get(THEME_KEY, "auto");
    if (userChangedTheme || (saved !== "light" && saved !== "dark")) return;
    themeMode = saved;
    applyTheme();
  };

  const scheduleApplyTheme = () => {
    if (themeMode !== "auto" || themeFrame !== null) return;
    const run = () => {
      themeFrame = null;
      applyTheme();
    };
    if (typeof requestAnimationFrame === "function") themeFrame = requestAnimationFrame(run);
    else themeFrame = setTimeout(run, 0);
  };

  // --- 5. 视频收集：增量发现 shadow root，空闲调度全量兜底 ---
  const observedRoots = new WeakSet();
  const shadowRoots = new Map(); // host -> shadowRoot
  const remoteSources = new Map(); // source -> Map(id -> remoteVideo)
  let recheckTimer = null;
  let pollTimer = null;

  const scheduleWork = (fn) => {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(fn, { timeout: 1000 });
    } else {
      setTimeout(fn, 0);
    }
  };

  const runCheck = () => {
    if (document.hidden) return;
    checkAndBindVideo();
    scheduleApplyTheme();
  };

  const scheduleRecheck = () => {
    if (recheckTimer) return;
    recheckTimer = setTimeout(() => {
      recheckTimer = null;
      scheduleWork(runCheck);
    }, 250);
  };

  const scanShadowHosts = (root) => {
    let all;
    try { all = root.querySelectorAll("*"); } catch (e) { return; }
    for (const el of all) {
      if (el.shadowRoot) registerShadowRoot(el.shadowRoot);
    }
  };

  const registerShadowRoot = (root) => {
    if (!root || typeof root.querySelectorAll !== "function") return;
    const host = root.host;
    if (host && shadowRoots.has(host)) return;
    observeTree(root);
    if (host) shadowRoots.set(host, root);
    scanShadowHosts(root);
    if (root.querySelector("video")) scheduleRecheck();
  };

  const observeTree = (root) => {
    if (typeof MutationObserver === "undefined" || observedRoots.has(root)) return;
    observedRoots.add(root);
    const obs = new MutationObserver((records) => {
      let need = false;
      for (const r of records) {
        for (const n of r.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.tagName === "VIDEO" || (n.querySelector && n.querySelector("video"))) need = true;
          if (n.shadowRoot) registerShadowRoot(n.shadowRoot);
          if (n.querySelectorAll) scanShadowHosts(n);
        }
        for (const n of r.removedNodes) {
          if (n.nodeType === 1 && (n.tagName === "VIDEO" || (n.querySelector && n.querySelector("video")))) need = true;
        }
      }
      if (need) scheduleRecheck();
    });
    try { obs.observe(root, { childList: true, subtree: true }); } catch (e) { /* 忽略 */ }
  };

  const seedShadowHosts = () => {
    let all;
    try { all = document.querySelectorAll("*"); } catch (e) { return; }
    for (const el of all) {
      if (el.shadowRoot) registerShadowRoot(el.shadowRoot);
    }
  };

  function collectVideos() {
    const out = [];
    const seen = new Set();

    const collectFrom = (root) => {
      if (!root || !root.querySelectorAll) return;
      observeTree(root);
      let videos;
      try { videos = root.querySelectorAll("video"); } catch (e) { return; }
      for (const v of videos) {
        if (!seen.has(v)) { seen.add(v); out.push(v); }
      }
    };

    collectFrom(document);
    for (const [host, root] of shadowRoots) {
      if (!host.isConnected) {
        shadowRoots.delete(host);
        continue;
      }
      collectFrom(root);
    }
    const now = Date.now();
    for (const [source, map] of remoteSources) {
      for (const [id, rv] of map) {
        if (!rv.frame.isConnected || now - rv.lastSeen > 8000) {
          map.delete(id);
        }
      }
      if (!map.size) remoteSources.delete(source);
    }
    for (const map of remoteSources.values()) {
      for (const rv of map.values()) out.push(rv);
    }
    return out;
  }

  const interactionTimes = new WeakMap();
  const isFrameVideo = (video) => video.remote === true;
  const isPlayingVideo = (video) => !video.paused && !video.ended && video.readyState > 0;

  const pickVideo = (videos) => {
    if (!videos.length) return null;
    const vv = window.visualViewport;
    const vw = vv ? vv.width : (window.innerWidth || 0);
    const vh = vv ? vv.height : (window.innerHeight || 0);
    const ox = vv ? vv.offsetLeft : 0;
    const oy = vv ? vv.offsetTop : 0;

    const factorOf = (video) => 1
      + (isPlayingVideo(video) ? 0.3 : 0)
      + (video.duration && isFinite(video.duration) ? 0.05 : 0)
      + Math.min(video.readyState || 0, 4) * 0.01;

    const scoreOf = (video) => {
      try {
        const rect = isFrameVideo(video) ? rectInFrame(video._rect, visibleBox(video.frame), video.frame) : visibleBox(video);
        if (!rect) return -1;
        const visibleW = Math.max(0, Math.min(rect.right, ox + vw) - Math.max(rect.left, ox));
        const visibleH = Math.max(0, Math.min(rect.bottom, oy + vh) - Math.max(rect.top, oy));
        const area = visibleW * visibleH;
        return area > 0 ? area * factorOf(video) : -1;
      } catch (e) {
        return -1;
      }
    };

    let best = null;
    let bestAreaScore = 0;
    let latestInteraction = 0;
    let bestPlaying = false;
    for (const video of videos) {
      const score = scoreOf(video);
      if (score <= 0) continue;
      const touched = interactionTimes.get(video) || 0;
      const playing = isPlayingVideo(video);
      if (touched < latestInteraction || (!touched && bestPlaying && !playing)) continue;
      if (touched > latestInteraction || (!touched && playing && !bestPlaying) || score > bestAreaScore) {
        best = video;
        bestAreaScore = score;
        latestInteraction = touched;
        bestPlaying = playing;
      }
    }
    if (best) return best;

    return videos.find(isPlayingVideo) ||
      videos.find((v) => v.duration && isFinite(v.duration) && v.readyState > 0) ||
      videos[0];
  };

  let activeVideo = null;
  let hasVideo = false;
  let displayedRate = 1;
  let lockedRate = null;
  let rateRequest = null;
  let webFullscreen = null;
  let hintTimer = null;

  const showHint = (text) => {
    setHintText(text);
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => setHintText(""), 3000);
  };

  const formatTime = (seconds, includeHours = false) => {
    if (!isFinite(seconds) || seconds < 0) return "--:--";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const pad = (n) => n.toString().padStart(2, "0");
    return includeHours || h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };

  const handleTimeUpdate = function () {
    if (this !== activeVideo || !this) return;
    const includeHours = Number.isFinite(this.duration) && this.duration >= 3600;
    const current = formatTime(this.currentTime, includeHours);
    const duration = Number.isFinite(this.duration) && this.duration >= 0
      ? `总时长 ${formatTime(this.duration, includeHours)}` : "";
    if (currentTimeText.textContent === current && durationText.textContent === duration) return;
    const hideDuration = !duration;
    const durationVisibilityChanged = durationText.hidden !== hideDuration;
    currentTimeText.textContent = current;
    durationText.textContent = duration;
    durationText.hidden = hideDuration;
    if (durationVisibilityChanged && !seekPanel.hidden) resizeControlsFrame();
    const label = `跳转到指定时间，当前 ${current}${duration ? "，" + duration : ""}`;
    timeDisplay.setAttribute("aria-label", label);
    timeDisplay.title = label;
  };

  const syncRateMenu = (video) => {
    const rate = video.playbackRate;
    if (!Number.isFinite(rate) || rate <= 0 || rate === displayedRate) return;
    displayedRate = rate;
    speedValue.textContent = `${rate}×`;
    speedButton.title = `播放倍速，当前 ${rate}×`;
    speedButton.setAttribute("aria-label", speedButton.title);
    const index = PLAYBACK_RATES.indexOf(rate);
    const custom = index < 0;
    const active = custom ? siteRateButton : rateButtons[index];
    if (custom) {
      siteRateButton.dataset.rate = String(rate);
      siteRateButton.textContent = `${rate}×`;
      siteRateButton.setAttribute("aria-label", `${rate} 倍速`);
    }
    const moveFocus = !custom && siteRateButton.matches(":focus");
    siteRateButton.hidden = !custom;
    for (const button of rateButtons) button.setAttribute("aria-pressed", String(button === active));
    if (moveFocus) active.focus({ preventScroll: true });
  };

  const cancelRateRequest = () => {
    if (rateRequest) clearTimeout(rateRequest.timer);
    rateRequest = null;
    speedButton.removeAttribute("aria-busy");
  };

  const setLock = (rate) => {
    lockedRate = rate;
    lockBtn.setAttribute("aria-pressed", String(rate !== null));
    lockBtn.title = rate === null ? "锁定倍速" : "解除倍速锁定";
  };

  const finishRateRequest = (success) => {
    const { video, rate } = rateRequest;
    cancelRateRequest();
    syncRateMenu(video);
    if (!success) {
      if (lockedRate === rate) setLock(null);
      showHint("未能设为 " + rate + "×，当前为 " + video.playbackRate + "×");
    }
  };

  const requestRate = (video, rate) => {
    cancelRateRequest();
    if (!video || !Number.isFinite(rate) || rate <= 0) return;
    const remote = isFrameVideo(video);
    const request = { video, rate, id: Math.random().toString(36).slice(2), timer: null };
    rateRequest = request;
    speedButton.setAttribute("aria-busy", "true");

    const attempt = (remaining) => {
      try {
        if (remote) {
          video.source.postMessage({ __cvc: true, type: "command", cmd: "rate",
            id: video.id, requestId: request.id, value: rate }, "*");
        } else {
          video.playbackRate = rate;
        }
      } catch (e) { /* 从实际速率判断结果 */ }
      syncRateMenu(video);
      if (!remote && lockedRate === null) {
        finishRateRequest(Math.abs(video.playbackRate - rate) < 0.001);
        return;
      }
      request.timer = setTimeout(() => {
        if (rateRequest !== request) return;
        if (Math.abs(video.playbackRate - rate) < 0.001) finishRateRequest(true);
        else if (remaining) attempt(remaining - 1);
        else finishRateRequest(false);
      }, remote ? 750 : 250);
    };
    attempt(1);
  };

  const handleRateChange = function () {
    if (this !== activeVideo || !this) return;
    syncRateMenu(this);
    if (lockedRate !== null && !rateRequest && Math.abs(this.playbackRate - lockedRate) >= 0.001) {
      requestRate(this, lockedRate);
    }
  };

  const unbindVideo = (video) => {
    if (!video || isFrameVideo(video)) return;
    video.removeEventListener("timeupdate", handleTimeUpdate);
    video.removeEventListener("loadedmetadata", handleTimeUpdate);
    video.removeEventListener("durationchange", handleTimeUpdate);
    video.removeEventListener("playing", handleRateChange);
    video.removeEventListener("ratechange", handleRateChange);
  };

  const pendingSeeks = new WeakMap();
  const seekBound = new WeakSet();
  const seekVideo = (video, target, isDelta = false) => {
    if (!video) return;
    const clamp = (value) => {
      const dur = video.duration;
      return dur && isFinite(dur) ? Math.max(0, Math.min(value, dur)) : Math.max(0, value);
    };

    if (isFrameVideo(video)) {
      const value = isDelta ? (video.currentTime || 0) + target : target;
      const t = clamp(value);
      try {
        video.source.postMessage({ __cvc: true, type: "command", cmd: "seek", id: video.id, value: t }, "*");
      } catch (e) { /* 忽略 */ }
      video.currentTime = t;
      return;
    }

    if (video.readyState === 0) {
      const prev = pendingSeeks.get(video);
      const value = isDelta ? (prev === undefined ? 0 : prev) + target : target;
      pendingSeeks.set(video, value);
      if (!seekBound.has(video)) {
        seekBound.add(video);
        video.addEventListener("loadedmetadata", () => {
          const v = pendingSeeks.get(video);
          if (v === undefined) return;
          pendingSeeks.delete(video);
          seekBound.delete(video);
          try { video.currentTime = clamp(v); } catch (e) { /* 忽略 */ }
        }, { once: true });
      }
      return;
    }
    pendingSeeks.delete(video);
    const value = isDelta ? video.currentTime + target : target;
    try { video.currentTime = clamp(value); } catch (e) { /* 忽略 */ }
  };

  const getTargetVideo = () => {
    checkAndBindVideo();
    return activeVideo;
  };

  // --- 6. 事件绑定 ---
  let suppressNextToggle = false;
  let drag = null;
  let lightFrame = null;
  let lightTimer = null;
  let lightPoint = null;

  const clearGlassLight = () => {
    clearTimeout(lightTimer);
    lightTimer = null;
    if (lightFrame !== null) cancelAnimationFrame(lightFrame);
    lightFrame = null;
    glass.classList.remove("cvc-glass-lit");
  };

  const pointerInPage = (e) => {
    const frameRect = controlsFrame.getBoundingClientRect();
    return { x: frameRect.left + e.clientX, y: frameRect.top + e.clientY };
  };
  const moveGlassLight = (e) => {
    if (!glassMotion?.matches || !e.isPrimary) return;
    clearTimeout(lightTimer);
    lightPoint = pointerInPage(e);
    if (lightFrame !== null) return;
    lightFrame = requestAnimationFrame(() => {
      lightFrame = null;
      const box = glass.getBoundingClientRect();
      glass.style.setProperty("--cvc-light-x", `${lightPoint.x - box.left}px`);
      glass.style.setProperty("--cvc-light-y", `${lightPoint.y - box.top}px`);
      glass.classList.add("cvc-glass-lit");
    });
  };

  listenOnControl(controls, "pointermove", moveGlassLight, { passive: true });
  listenOnControl(controls, "pointerdown", moveGlassLight, { passive: true });
  listenOnControl(controls, "pointerup", (e) => {
    if (e.isPrimary && e.pointerType !== "mouse") lightTimer = setTimeout(clearGlassLight, 160);
  }, { passive: true });
  listenOnControl(controls, "pointerleave", (e) => {
    if (e.pointerType === "mouse") clearGlassLight();
  }, { passive: true });
  listenOnControl(controls, "pointercancel", clearGlassLight, { passive: true });

  const onPointerDown = (e) => {
    if (panelVisible || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (drag || !e.isPrimary) return;
    suppressNextToggle = false;
    const rect = controller.getBoundingClientRect();
    drag = {
      previous: togglePos,
      id: e.pointerId,
      start: pointerInPage(e),
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      moved: false
    };
    try { toggleBtn.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
  };

  const onPointerMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const point = pointerInPage(e);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 6) return;
      glassAnimation?.cancel();
      drag.moved = true;
    }
    e.preventDefault();
    togglePos = clampPos({ x: drag.originX + dx, y: drag.originY + dy });
    applyTogglePos();
  };

  const onPointerUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    if (e.type === "pointercancel") {
      togglePos = drag.previous;
      applyTogglePos();
    }
    drag = null;
    try { toggleBtn.releasePointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
    if (e.type !== "pointerup") return;
    if (moved) {
      suppressNextToggle = true;
      Storage.set(POS_KEY, togglePos);
    }
  };

  listenOnControl(toggleBtn, "pointerdown", onPointerDown);
  listenOnControl(toggleBtn, "pointermove", onPointerMove, { passive: false });
  listenOnControl(toggleBtn, "pointerup", onPointerUp);
  listenOnControl(toggleBtn, "pointercancel", onPointerUp);
  window.addEventListener("resize", () => {
    glassAnimation?.cancel();
    updateControlsLayout();
    applyTogglePos();
    if (hasVideo) scheduleRecheck();
  });
  document.addEventListener("scroll", () => {
    if (hasVideo) scheduleRecheck();
  }, { capture: true, passive: true });

  listenForVideoInteraction((video) => {
    interactionTimes.set(video, Date.now());
    scheduleRecheck();
  }, controller);

  const togglePanel = () => {
    if (!stateLoaded) userToggledBeforeLoad = true;
    panelVisible = !panelVisible;
    morphGlass(applyToUI);
    Storage.set(STATE_KEY, panelVisible);
  };
  listenOnControl(toggleBtn, "click", (e) => {
    if (suppressNextToggle && e.detail !== 0) { suppressNextToggle = false; return; }
    togglePanel();
  });

  for (const button of skipButtons) {
    let holdTimer;
    let held = false;
    const cancelHold = () => clearTimeout(holdTimer);
    listenOnControl(button, "pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      cancelHold();
      held = false;
      holdTimer = setTimeout(() => {
        if (!button.isConnected || !panelVisible) return;
        held = true;
        if (morePanel.hidden) animateDrawer("more");
      }, 550);
    });
    for (const event of ["pointerup", "pointercancel", "pointerleave"]) {
      listenOnControl(button, event, cancelHold);
    }
    listenOnControl(button, "contextmenu", (e) => e.preventDefault());
    listenOnControl(button, "click", (e) => {
      if (held && e.detail) {
        held = false;
        return;
      }
      const video = getTargetVideo();
      if (!video) return;
      seekVideo(video, Number(button.dataset.skip), true);
      if (!morePanel.hidden) animateDrawer(null);
    });
  }

  listenOnControl(skipStepButton, "click", () => {
    const nextStep = SKIP_STEPS[(SKIP_STEPS.indexOf(skipStep) + 1) % SKIP_STEPS.length];
    userChangedSkipStep = true;
    applySkipStep(nextStep);
    skipStepWrite = skipStepWrite.then(() => Storage.set(SKIP_STEP_KEY, nextStep));
  });

  const openSpeedDrawer = (moveFocus) => {
    if (!getTargetVideo()) return;
    animateDrawer("speed");
    if (moveFocus) speedPanel.querySelector('[aria-pressed="true"]:not([hidden])')?.focus({ preventScroll: true });
  };
  listenOnControl(speedButton, "click", (e) => {
    if (speedPanel.hidden) openSpeedDrawer(e.detail === 0);
    else animateDrawer(null);
  });
  listenOnControl(speedButton, "keydown", (e) => {
    if (!speedPanel.hidden || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    openSpeedDrawer(true);
  });
  listenOnControl(speedPanel, "click", (e) => {
    const option = e.target.closest("button[data-rate]");
    if (!option || option.hidden) return;
    const rate = Number(option.dataset.rate);
    const video = getTargetVideo();
    const moveFocus = panelHasFocus();
    animateDrawer(null);
    if (moveFocus) speedButton.focus({ preventScroll: true });
    if (!video || video.playbackRate === rate) return;
    if (lockedRate !== null) setLock(rate);
    requestRate(video, rate);
  });
  const rateDirections = new Map([["ArrowLeft", -1], ["ArrowRight", 1], ["ArrowUp", -4], ["ArrowDown", 4]]);
  listenOnControl(speedPanel, "keydown", (e) => {
    const step = rateDirections.get(e.key);
    if (step === undefined) return;
    const options = rateButtons.filter((button) => !button.hidden);
    const index = options.indexOf(e.target);
    if (index < 0) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(index + step, options.length - 1));
    options[next].focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!speedPanel.hidden && !e.composedPath().includes(controller)) animateDrawer(null);
  }, { capture: true, passive: true });

  listenOnControl(lockBtn, "click", () => {
    const video = getTargetVideo();
    if (!video) return;
    if (lockedRate !== null) {
      cancelRateRequest();
      setLock(null);
    } else {
      setLock(rateRequest ? rateRequest.rate : video.playbackRate);
      handleRateChange.call(video);
    }
  });

  listenOnControl(moreBtn, "click", () => animateDrawer(morePanel.hidden ? "more" : null));

  let themeHoldTimer = null;
  let themeHoldHandled = false;
  const restoreAutomaticTheme = () => {
    saveThemeMode("auto");
    showHint("已恢复自动配色");
  };
  listenOnControl(themeButton, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    themeHoldHandled = false;
    clearTimeout(themeHoldTimer);
    themeHoldTimer = setTimeout(() => {
      if (morePanel.hidden || !themeButton.isConnected) return;
      themeHoldHandled = true;
      restoreAutomaticTheme();
    }, 550);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((type) => {
    listenOnControl(themeButton, type, () => clearTimeout(themeHoldTimer));
  });
  listenOnControl(themeButton, "contextmenu", (e) => e.preventDefault());
  listenOnControl(themeButton, "keydown", (e) => {
    if (e.key !== "Enter" || !e.shiftKey) return;
    e.preventDefault();
    if (!e.repeat) restoreAutomaticTheme();
  });
  listenOnControl(themeButton, "click", (e) => {
    if (e.detail && themeHoldHandled) return;
    saveThemeMode(isLightTheme ? "dark" : "light");
  });

  const parseTime = (value) => {
    const text = value.trim().replace(/：/g, ":").replace(",", ".");
    const match = /^(\d+(?::\d+){0,2})(\.\d+)?$/.exec(text);
    if (!match) return null;
    const parts = match[1].split(":").map(Number);
    if (parts.slice(1).some((part) => part >= 60)) return null;
    const seconds = parts.reduce((total, part) => total * 60 + part, 0);
    const fraction = match[2] || "";
    const target = seconds + Number(`0${fraction}`);
    return Number.isFinite(target) ? { seconds, fraction, target } : null;
  };

  const readSeekFields = () => {
    if (!timeTotal.hidden) return { field: timeInput, time: parseTime(timeInput.value) };
    const hours = timeHours.value.trim();
    const minutes = timeMinutes.value.trim();
    const seconds = timeSeconds.value.trim();
    if ((!hours && !minutes && !seconds) || !/^\d*$/.test(hours) || !Number.isFinite(Number(hours) * 3600)) {
      return { field: timeHours };
    }
    if (!/^\d*$/.test(minutes) || Number(minutes) >= 60) return { field: timeMinutes };
    if (seconds && !/^\d+(?:[.,]\d+)?$/.test(seconds)) return { field: timeSeconds };
    return { field: timeSeconds, time: parseTime(`${hours || 0}:${minutes || 0}:${seconds || 0}`) };
  };

  const fillSeekFields = ({ seconds, fraction = "" }) => {
    const [hours, minutes, wholeSeconds] = formatTime(seconds, true).split(":");
    timeHours.value = hours;
    timeMinutes.value = minutes;
    timeSeconds.value = wholeSeconds + fraction;
    timeInput.value = `${seconds}${fraction}`;
  };

  for (const input of timeInputs) {
    listenOnControl(input, "focus", () => input.select());
  }

  listenOnControl(timeDisplay, "click", () => {
    if (!seekPanel.hidden) { animateDrawer(null); return; }
    const video = getTargetVideo();
    if (!video) return;
    const position = video.currentTime;
    const time = Number.isFinite(position) && parseTime(position.toFixed(2).replace(/\.?0+$/, ""));
    if (time) fillSeekFields(time);
    else for (const input of timeInputs) input.value = "";
    animateDrawer("seek");
  });

  listenOnControl(timeMode, "click", () => {
    const { time } = readSeekFields();
    if (time) fillSeekFields(time);
    const useTotal = timeTotal.hidden;
    timeParts.hidden = useTotal;
    timeTotal.hidden = !useTotal;
    timeMode.setAttribute("aria-pressed", String(useTotal));
    timeMode.title = useTotal ? "切换到时分秒" : "切换到总秒数";
    clearSeekError();
  });

  const setSeekError = (field, message) => {
    field.setAttribute("aria-invalid", "true");
    showHint(message);
  };

  listenOnControl(timeParts, "paste", (e) => {
    const value = e.clipboardData?.getData("text/plain");
    if (!value || !/[:：]/.test(value)) return;
    e.preventDefault();
    const time = parseTime(value);
    clearSeekError();
    if (time) fillSeekFields(time);
    else setSeekError(e.target, "请输入有效的时间，例如 01:02:30");
  });

  const submitTime = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const { field, time } = readSeekFields();
    if (!time) {
      setSeekError(field, timeTotal.hidden ? "请输入时分秒，分和秒须小于 60" : "请输入总秒数，例如 90 或 90.5");
      return;
    }
    const video = getTargetVideo();
    if (!video) return;
    seekVideo(video, time.target);
    const moveFocus = panelHasFocus();
    animateDrawer(null);
    if (moveFocus) timeDisplay.focus({ preventScroll: true });
  };
  listenOnControl(seekPanel, "input", clearSeekError);
  listenOnControl(seekPanel, "submit", submitTime);
  listenOnControl(seekPanel, "keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && timeInputs.includes(e.target)) submitTime(e);
  });

  listenOnControl(controls, "keydown", (e) => {
    if (e.key === "Escape") {
      const drawer = drawers.find(({ panel }) => !panel.hidden);
      if (drawer) {
        e.preventDefault();
        animateDrawer(null);
        drawer.button.focus({ preventScroll: true });
      } else if (webFullscreen) exitWebFullscreen();
    }
  });

  // 触碰后的模拟鼠标事件会让下方播放器收到 mouseout，即使按钮在 iframe 内。
  let buttonTap = null;
  listenOnControl(controls, "touchstart", (e) => {
    buttonTap = null;
    if (e.target.closest("input, label")) return;
    e.preventDefault();
    const button = e.target.closest("button");
    if (button && e.touches.length === 1) buttonTap = { button, start: e.changedTouches[0] };
  }, { passive: false });
  listenOnControl(controls, "touchmove", (e) => {
    if (!buttonTap) return;
    const { start } = buttonTap;
    const touch = e.changedTouches[0];
    if (touch.identifier === start.identifier &&
        Math.abs(touch.screenX - start.screenX) + Math.abs(touch.screenY - start.screenY) > 10) {
      buttonTap = null;
    }
  }, { passive: true });
  listenOnControl(controls, "touchcancel", () => { buttonTap = null; });
  listenOnControl(controls, "touchend", (e) => {
    const tap = buttonTap;
    buttonTap = null;
    if (e.target.closest("input, label")) return;
    e.preventDefault();
    if (!tap || tap.button.disabled || e.touches.length) return;
    const touch = e.changedTouches[0];
    if (touch.identifier !== tap.start.identifier) return;
    const target = controls.ownerDocument.elementFromPoint(touch.clientX, touch.clientY);
    if (target?.closest("button") !== tap.button) return;
    tap.button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  }, { passive: false });

  // 聚焦输入框会让主页面失焦，某些播放器会随之暂停。
  let playbackBeforeInputFocus = null;
  const rememberInputPlayback = (e) => {
    if (!e.isTrusted || e.button !== 0 || controls.ownerDocument.hasFocus()) return;
    const input = e.target.closest?.("input") || e.target.closest?.("label")?.control;
    if (!input) return;
    const video = getTargetVideo();
    if (!video || isFrameVideo(video) || !isPlayingVideo(video)) return;
    const playback = { input, video, source: video.currentSrc };
    playbackBeforeInputFocus = playback;
    setTimeout(() => {
      if (playbackBeforeInputFocus === playback) playbackBeforeInputFocus = null;
    }, 0);
  };
  listenOnControl(controls, "mousedown", (e) => {
    if (e.button === 0 && e.target.closest?.("button")) e.preventDefault();
    else rememberInputPlayback(e);
  });
  listenOnControl(controls, "click", rememberInputPlayback);
  listenOnControl(controls, "focusin", (e) => {
    const playback = playbackBeforeInputFocus;
    playbackBeforeInputFocus = null;
    if (playback?.input !== e.target) return;
    const { video, source } = playback;
    if (video !== activeVideo || !video.isConnected || video.currentSrc !== source ||
        !video.paused || video.ended || video.currentTime >= video.duration) return;
    try { video.play()?.catch(() => {}); } catch (err) { /* 播放器拒绝恢复 */ }
  });

  // --- 7. 全屏与生命周期 ---
  const getFullscreenElement = () => {
    let element = document.fullscreenElement || document.webkitFullscreenElement;
    while (element && element.shadowRoot && element.shadowRoot.fullscreenElement) {
      element = element.shadowRoot.fullscreenElement;
    }
    return element;
  };

  const canHostPanel = (el) => el && !["VIDEO", "IFRAME", "FRAME"].includes(el.tagName);
  let shadowStyle = null;
  const attachController = () => {
    if (!document.body || !hasVideo) return;
    const fs = getFullscreenElement();
    const container = webFullscreen ? webFullscreen.panelHost :
      (canHostPanel(fs) && fs !== document.documentElement ? fs : document.body);
    const host = container.shadowRoot || container;
    const root = host.getRootNode();
    if (shadowStyle && shadowStyle.getRootNode() !== root) {
      shadowStyle.remove();
      shadowStyle = null;
    }
    if (root.host && !shadowStyle) {
      shadowStyle = style.cloneNode(true);
      root.appendChild(shadowStyle);
    }
    if (controller.parentNode !== host) {
      glassAnimation?.cancel();
      clearGlassLight();
      if (controller.isConnected && typeof host.moveBefore === "function") host.moveBefore(controller, null);
      else host.appendChild(controller);
      applyTheme();
    }
    mountControls();
  };

  const leaveNativeFullscreen = () => {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) {
      try { Promise.resolve(exit.call(document)).catch(() => {}); } catch (e) { /* 已退出 */ }
    }
  };

  const exitWebFullscreen = () => {
    const state = webFullscreen;
    if (!state) return;
    webFullscreen = null;
    state.stage.classList.remove("cvc-web-stage");
    state.media.classList.remove("cvc-web-media");
    document.documentElement.classList.remove("cvc-web-full");
    fullscreenBtn.title = "网页全屏";
    fullscreenBtn.setAttribute("aria-pressed", "false");
    if (state.ownsNative && getFullscreenElement() === state.host) leaveNativeFullscreen();
    attachController();
    window.scrollTo(state.x, state.y);
  };

  listenOnControl(fullscreenBtn, "click", async () => {
    glassAnimation?.cancel();
    const moveFocus = panelHasFocus();
    setDrawer(null);
    if (webFullscreen) {
      exitWebFullscreen();
      if (moveFocus) moreBtn.focus({ preventScroll: true });
      return;
    }
    const video = getTargetVideo();
    if (!video) return;
    const media = isFrameVideo(video) ? video.frame : video;
    const parent = media.parentElement || media.getRootNode().host;
    const singlePlayer = parent && parent !== document.body && parent !== document.documentElement &&
      parent.querySelectorAll("video, iframe:not(.cvc-controls-frame), frame").length <= 1;
    const stage = singlePlayer ? parent : media;
    const panelHost = canHostPanel(stage) ? stage : document.body;
    const host = panelHost === document.body ? document.documentElement : panelHost;
    const state = { video, stage, media, panelHost, host, x: window.scrollX, y: window.scrollY,
      ownsNative: false, enteredNative: false };
    webFullscreen = state;
    document.documentElement.classList.add("cvc-web-full");
    stage.classList.add("cvc-web-stage");
    media.classList.add("cvc-web-media");
    fullscreenBtn.title = "退出网页全屏";
    fullscreenBtn.setAttribute("aria-pressed", "true");
    attachController();
    if (moveFocus) moreBtn.focus({ preventScroll: true });
    const request = host.requestFullscreen || host.webkitRequestFullscreen;
    if (!request || getFullscreenElement()) return;
    state.ownsNative = true;
    try {
      await request.call(host);
      if (webFullscreen === state) state.enteredNative = getFullscreenElement() === host;
      else if (!webFullscreen && getFullscreenElement() === host) leaveNativeFullscreen();
    } catch (e) { state.ownsNative = false; } // 浏览器未授权时继续使用网页内的全屏布局。
  });

  const checkAndBindVideo = () => {
    if (document.body && document.body !== knownBody) {
      seedShadowHosts();
      setupThemeObserver();
    }
    const videos = collectVideos();
    hasVideo = videos.length > 0;
    if (webFullscreen && !videos.includes(webFullscreen.video)) exitWebFullscreen();
    if (IS_IOS) {
      videos.forEach((v) => {
        if (isFrameVideo(v)) return;
        if (!v.hasAttribute("playsinline")) v.setAttribute("playsinline", "");
        if (!v.hasAttribute("webkit-playsinline")) v.setAttribute("webkit-playsinline", "");
      });
    }

    const next = webFullscreen ? webFullscreen.video : pickVideo(videos);
    if (next !== activeVideo) {
      cancelRateRequest();
      unbindVideo(activeVideo);
      activeVideo = next;
      if (next) {
        if (!isFrameVideo(next)) {
          next.addEventListener("timeupdate", handleTimeUpdate);
          next.addEventListener("loadedmetadata", handleTimeUpdate);
          next.addEventListener("durationchange", handleTimeUpdate);
          next.addEventListener("playing", handleRateChange);
          next.addEventListener("ratechange", handleRateChange);
        }
        handleTimeUpdate.call(next);
        handleRateChange.call(next);
      }
    }
    if (hasVideo) attachController();
    else {
      if (controller.parentNode) controller.remove();
      if (shadowStyle) { shadowStyle.remove(); shadowStyle = null; }
      setDrawer(null);
    }
  };

  const onFullscreenChange = () => {
    if (webFullscreen && webFullscreen.ownsNative) {
      if (getFullscreenElement() === webFullscreen.host) webFullscreen.enteredNative = true;
      else if (webFullscreen.enteredNative) exitWebFullscreen();
    }
    attachController();
  };
  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && webFullscreen && !e.defaultPrevented) exitWebFullscreen();
  });

  let themeObserver = null;
  let knownBody = null;
  const setupThemeObserver = () => {
    if (typeof MutationObserver === "undefined") return;
    if (themeObserver) themeObserver.disconnect();
    themeObserver = new MutationObserver((records) => {
      for (const r of records) {
        if (r.target === controller || controller.contains(r.target)) continue;
        scheduleApplyTheme();
        return;
      }
    });
    const options = {
      attributes: true,
      attributeFilter: [
        "class", "style", "theme", "data-theme", "data-mode",
        "data-color-scheme", "data-bs-theme"
      ],
      subtree: true
    };
    const root = document.documentElement || document.body;
    if (root) themeObserver.observe(root, options);
    knownBody = document.body;
  };

  if (window.matchMedia) {
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    if (typeof darkQuery.addEventListener === "function") darkQuery.addEventListener("change", scheduleApplyTheme);
    else if (typeof darkQuery.addListener === "function") darkQuery.addListener(scheduleApplyTheme);
  }

  // --- iframe 桥接：子框架上报状态，顶层统一控制 ---
  window.addEventListener("message", (e) => {
    const d = e.data;
    if (!d || d.__cvc !== true || !e.source || e.source === controlsFrame.contentWindow) return;
    let map = remoteSources.get(e.source);
    if (d.type === "rateAck") {
      const request = rateRequest;
      const video = map && map.get(d.id);
      if (!request || video !== request.video || d.requestId !== request.id || !Number.isFinite(d.value)) return;
      video.playbackRate = d.value;
      video.lastSeen = Date.now();
      syncRateMenu(video);
      if (lockedRate === null && Math.abs(d.value - request.rate) < 0.001) finishRateRequest(true);
      return;
    }
    if (d.type === "interaction") {
      const video = map && map.get(d.id);
      if (video) {
        interactionTimes.set(video, Date.now());
        scheduleRecheck();
      }
      return;
    }
    if (d.type !== "videos" || !Array.isArray(d.videos)) return;
    const frame = findFrameElement(e.source, e.origin, shadowRoots);
    if (!frame) return;
    if (!map) { map = new Map(); remoteSources.set(e.source, map); }
    const seen = new Set();
    for (const info of d.videos) {
      if (!info || info.id === undefined || !info.rect) continue;
      seen.add(info.id);
      let rv = map.get(info.id);
      if (!rv) {
        rv = { remote: true, source: e.source, id: info.id, frame };
        map.set(info.id, rv);
      }
      rv.lastSeen = Date.now();
      rv.currentTime = info.currentTime;
      rv.duration = info.duration;
      rv.paused = info.paused;
      rv.ended = info.ended;
      rv.readyState = info.readyState;
      rv.playbackRate = info.playbackRate;
      rv._rect = info.rect;
      if (Number.isFinite(info.interactedAt) && info.interactedAt > (interactionTimes.get(rv) || 0)) {
        interactionTimes.set(rv, Math.min(info.interactedAt, rv.lastSeen));
      }
      if (activeVideo === rv) {
        if (rateRequest && rateRequest.video === rv && lockedRate === null &&
            Math.abs(rv.playbackRate - rateRequest.rate) < 0.001) finishRateRequest(true);
        handleTimeUpdate.call(rv);
        handleRateChange.call(rv);
      }
    }
    for (const id of map.keys()) if (!seen.has(id)) map.delete(id);
    scheduleRecheck();
  });

  const startPolling = () => {
    if (pollTimer) return;
    pollTimer = setInterval(() => scheduleWork(runCheck), 5000);
  };

  const stopPolling = () => {
    if (!pollTimer) return;
    clearInterval(pollTimer);
    pollTimer = null;
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPolling();
    else { startPolling(); runCheck(); }
  });

  const init = () => {
    initGlassRefraction();
    initTheme();
    initState();
    checkAndBindVideo();
    startPolling();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  function findFrameElement(source, origin, roots) {
    for (const root of [document, ...roots.values()]) {
      for (const frame of root.querySelectorAll("iframe, frame")) {
        if (frame.contentWindow !== source) continue;
        const src = frame.getAttribute("src");
        if (src && src !== "about:blank" && origin && origin !== "null") {
          try {
            const u = new URL(src, location.href);
            if (u.origin === location.origin && origin !== u.origin) return null;
          } catch (e) { /* 相对地址已失效 */ }
        }
        return frame;
      }
    }
    return null;
  }

  function visibleBox(el) {
    if (!el.isConnected) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    for (let node = el; node; node = node.parentElement || node.getRootNode().host) {
      const css = getComputedStyle(node);
      if (css.display === "none" || css.visibility === "hidden" || Number(css.opacity) <= 0.01) return null;
    }
    return rect;
  }

  function rectInFrame(rect, box, frame) {
    if (!box || !rect) return null;
    const sx = box.width / frame.offsetWidth;
    const sy = box.height / frame.offsetHeight;
    const x = box.left + frame.clientLeft * sx;
    const y = box.top + frame.clientTop * sy;
    const left = x + Math.max(0, rect.left) * sx;
    const top = y + Math.max(0, rect.top) * sy;
    const right = x + Math.min(frame.clientWidth, rect.right) * sx;
    const bottom = y + Math.min(frame.clientHeight, rect.bottom) * sy;
    return right > left && bottom > top ? { left, top, right, bottom, width: right - left, height: bottom - top } : null;
  }

  function listenForVideoInteraction(onVideo, ignore) {
    const listener = (e) => {
      const path = e.composedPath();
      if (ignore && path.includes(ignore)) return;
      let video = path.find((el) => el.tagName === "VIDEO");
      if (!video && e.type === "pointerdown") {
        const root = e.target.getRootNode();
        const hits = root.elementsFromPoint ? root.elementsFromPoint(e.clientX, e.clientY) : [];
        video = hits.find((el) => el.tagName === "VIDEO" && path.includes(el.parentNode));
      }
      if (video) onVideo(video);
    };
    document.addEventListener("pointerdown", listener, { capture: true, passive: true });
    document.addEventListener("focusin", listener, true);
  }

  function initFrameAgent() {
    const frameId = Math.random().toString(36).slice(2);
    const shadowHosts = new Map();
    const childVideos = new Map();
    const childOwners = new Map();
    const interactions = new WeakMap();
    let reportTimer = null;
    let pollTimer = null;
    let lastHadVideos = false;

    const post = (payload) => {
      try { parent.postMessage(Object.assign({ __cvc: true, frameId }, payload), "*"); } catch (e) { /* 忽略 */ }
    };

    const registerShadow = (root) => {
      if (!root || typeof root.querySelectorAll !== "function") return;
      const host = root.host;
      if (host && shadowHosts.has(host)) return;
      if (host) shadowHosts.set(host, root);
      let all;
      try { all = root.querySelectorAll("*"); } catch (e) { return; }
      for (const el of all) if (el.shadowRoot) registerShadow(el.shadowRoot);
    };

    const seed = () => {
      let all;
      try { all = document.querySelectorAll("*"); } catch (e) { return; }
      for (const el of all) if (el.shadowRoot) registerShadow(el.shadowRoot);
    };

    const collect = () => {
      const out = [];
      const seen = new WeakSet();
      const addFrom = (root) => {
        if (!root || !root.querySelectorAll) return;
        let videos;
        try { videos = root.querySelectorAll("video"); } catch (e) { return; }
        for (const v of videos) if (!seen.has(v)) { seen.add(v); out.push(v); }
      };
      addFrom(document);
      for (const [host, root] of shadowHosts) {
        if (!host.isConnected) { shadowHosts.delete(host); continue; }
        addFrom(root);
      }
      return out;
    };

    const idOf = (v) => {
      if (!v.__cvcId) v.__cvcId = frameId + "-" + Math.random().toString(36).slice(2);
      return v.__cvcId;
    };

    const emptyRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };

    const report = () => {
      if (reportTimer) return;
      reportTimer = setTimeout(() => {
        reportTimer = null;
        const now = Date.now();
        for (const [child, entry] of childVideos) {
          if (entry.frame.isConnected && now - entry.at <= 8000) continue;
          childVideos.delete(child);
          for (const [id, owner] of childOwners) {
            if (owner === child) childOwners.delete(id);
          }
        }
        const own = collect().map((v) => ({
          id: idOf(v),
          currentTime: v.currentTime,
          duration: v.duration,
          paused: v.paused,
          ended: v.ended,
          readyState: v.readyState,
          playbackRate: v.playbackRate,
          interactedAt: interactions.get(v) || 0,
          rect: visibleBox(v)?.toJSON() || emptyRect
        }));
        const nested = [];
        for (const { frame, infos } of childVideos.values()) {
          const box = visibleBox(frame);
          for (const info of infos) {
            nested.push({ ...info, rect: rectInFrame(info.rect, box, frame) || emptyRect });
          }
        }
        const videos = own.concat(nested);
        if (!videos.length && !lastHadVideos) return;
        lastHadVideos = videos.length > 0;
        post({ type: "videos", videos });
      }, 200);
    };

    if (typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver((records) => {
        let changed = false;
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === "VIDEO" || (n.querySelector && n.querySelector("video"))) changed = true;
            if (n.shadowRoot) registerShadow(n.shadowRoot);
            if (n.querySelectorAll) {
              let all;
              try { all = n.querySelectorAll("*"); } catch (e) { all = null; }
              if (all) for (const el of all) if (el.shadowRoot) registerShadow(el.shadowRoot);
            }
          }
          for (const n of r.removedNodes) {
            if (n.nodeType === 1 && (n.tagName === "VIDEO" || (n.querySelector && n.querySelector("video")))) changed = true;
          }
        }
        if (changed) report();
      });
      obs.observe(document, { childList: true, subtree: true });
    }

    window.addEventListener("message", (e) => {
      const d = e.data;
      if (!d || d.__cvc !== true) return;

      if ((d.type === "rateAck" || d.type === "interaction") && e.source && e.source !== parent) {
        if (childOwners.get(d.id) === e.source) post(d);
        return;
      }

      if (d.type === "videos" && e.source && e.source !== parent) {
        const frame = findFrameElement(e.source, e.origin, shadowHosts);
        if (!frame || !Array.isArray(d.videos)) return;
        const infos = d.videos.filter((info) => info && info.id !== undefined && info.rect);
        for (const info of infos) childOwners.set(info.id, e.source);
        const seen = new Set(infos.map((info) => info.id));
        for (const [id, owner] of childOwners) {
          if (owner === e.source && !seen.has(id)) childOwners.delete(id);
        }
        childVideos.set(e.source, { at: Date.now(), frame, infos });
        report();
        return;
      }

      if (d.type !== "command" || e.source !== parent) return;
      const owner = childOwners.get(d.id);
      if (owner && owner !== parent) {
        try { owner.postMessage(d, "*"); } catch (err) { /* 忽略 */ }
        return;
      }
      const v = collect().find((x) => idOf(x) === d.id);
      if (!v) return;
      try {
        if (d.cmd === "seek") v.currentTime = d.value;
        else if (d.cmd === "rate") {
          v.playbackRate = d.value;
          post({ type: "rateAck", id: d.id, requestId: d.requestId, value: v.playbackRate });
        }
      } catch (err) { /* 忽略 */ }
      report();
    });

    listenForVideoInteraction((video) => {
      interactions.set(video, Date.now());
      post({ type: "interaction", id: idOf(video) });
      report();
    });
    document.addEventListener("scroll", report, { capture: true, passive: true });
    ["timeupdate", "playing", "pause", "ratechange", "loadedmetadata"].forEach((type) => {
      document.addEventListener(type, report, true);
    });
    const setPollInterval = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(report, document.hidden ? 5000 : 1000);
    };
    document.addEventListener("visibilitychange", () => {
      setPollInterval();
      if (!document.hidden) report();
    });
    seed();
    setPollInterval();
    report();
  }
})();
