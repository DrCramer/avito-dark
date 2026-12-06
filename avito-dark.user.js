// ==UserScript==
// @name         Авито — тёмная тема
// @namespace    local.avito.theme
// @version      1.4.33
// @description  Тёмная тема с сохранением цветов фотографий. Переключатель в меню Tampermonkey.
// @homepageURL  https://github.com/DrCramer/avito-dark
// @updateURL    https://raw.githubusercontent.com/DrCramer/avito-dark/main/avito-dark.user.js
// @downloadURL  https://raw.githubusercontent.com/DrCramer/avito-dark/main/avito-dark.user.js
// @match        https://avito.ru/*
// @match        https://*.avito.ru/*
// @run-at       document-start
// @sandbox      DOM
// @noframes
// @grant        GM_addElement
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// ==/UserScript==

(() => {
    'use strict';

    const setting = 'avito-dark-enabled';
    const pageColor = '#181b20';
    const panelColor = '#20242a';
    const fieldColor = '#2a3038';
    const textColor = '#edf0f4';
    const pageCss = `
        :root { color-scheme: dark !important; color: ${textColor} !important; }
        :root, :root body, :root body > #app {
            background-color: ${pageColor} !important;
        }
        :root body { color: ${textColor} !important; }
        /* The navbar is rendered before the rest of the site has finished loading. */
        :root [data-marker="header/navbar"] {
            background-color: ${panelColor} !important;
            color: ${textColor} !important;
        }
        :root [data-marker="header/username-button"] > [role="button"] {
            background-color: ${panelColor} !important;
        }
        :root [data-marker="header/menu-profile"] > div:has(a[href]),
        :root [data-marker="header/menu-profile"] > div > div:has(a[href="/profile"]) {
            background-color: ${panelColor} !important;
        }
        :root [style*="--route-fallback-loader-offset:"] > span > svg [stroke]:not([stroke="none"]) {
            stroke: ${textColor} !important;
        }
        :root [style*="--route-fallback-loader-offset:"] > span > svg [fill]:not([fill="none"]) {
            fill: ${textColor} !important;
        }
        /* Общий класс заливки Kitty Skeleton нужен для заглушек без data-marker. */
        :root :is([data-marker$="/skeleton"], .edd2186806a9484c) {
            --theme-semantics-components-skeleton-start: ${fieldColor} !important;
            background-color: ${fieldColor} !important;
            animation: none !important;
        }
    `;
    let pageSheet;
    let pageStyle;
    let colorSchemeMeta;

    function setPageColors(on) {
        if (on && !colorSchemeMeta && document.documentElement) {
            // Set the browser's canvas color before the page styles are resolved.
            colorSchemeMeta = document.createElement('meta');
            colorSchemeMeta.name = 'color-scheme';
            colorSchemeMeta.content = 'dark';
            (document.head || document.documentElement).prepend(colorSchemeMeta);
        } else if (!on && colorSchemeMeta) {
            colorSchemeMeta.remove();
            colorSchemeMeta = undefined;
        }
        if (pageSheet) {
            pageSheet.disabled = !on;
        } else if (on && !pageStyle && 'adoptedStyleSheets' in document) {
            // This can paint the viewport even before the parser creates <html>.
            try {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(pageCss);
                document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
                pageSheet = sheet;
            } catch {
                // Some userscript sandboxes cannot adopt a stylesheet into the page.
            }
        }
        if (pageSheet) return;
        if (on && document.documentElement) pageStyle ??= GM_addStyle(pageCss);
        if (!on && pageStyle) {
            pageStyle.remove();
            pageStyle = undefined;
        }
    }

    setPageColors(GM_getValue(setting, true) !== false);

    const active = 'data-avito-night';
    const tones = 'data-avito-night-tones';
    const scope = ':root[' + active + ']';
    const media = 'svg, img, picture, video, canvas, iframe, object, embed, ymaps, [class^="ymaps-"], [class^="ymaps3--"]';
    const skip = media + ', head, script, style, link, template, noscript, meta, source, input[type="color"], ' +
        '[hidden]:not([hidden="until-found"]), dialog:not([open])';
    const controlText = ':where(div, span, p, small, strong, h1, h2, h3, h4, h5, h6)';
    const layoutSurfaces = [
        '#app > div', '#app > div > :is(div, main)', '#app main',
        '[data-marker="layout/header-wrapper"]', '[data-marker="search-form"]',
        '[data-marker="item-navigation"]', '[data-marker="header-navigation"]',
        '[class^="singlePageWrapper-"]', '[class^="singlePageWrapper-"] > [class^="theme-"]',
        '[class^="singlePageWrapper-"] > [class^="theme-"] > :is([class^="header-"], [class^="center-"])',
        '[elementtiming="bx.catalog.container"]', '[data-marker="search-filters"]'
    ].join(', ');
    const layoutLimit = 24;
    const paint = {
        page: pageColor, panel: panelColor, field: fieldColor, raised: '#353c46',
        bluePanel: '#203749', greenPanel: '#213a30', warmPanel: '#41352a',
        purplePanel: '#343048', redPanel: '#432c35',
        text: textColor, muted: '#b4beca', ink: '#101418', white: '#ffffff', black: '#000000',
        blue: '#81caff', green: '#89d9ac', warm: '#f5c48c', purple: '#c6b1ff', red: '#ffa9ae',
        line: '#47525f'
    };
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    const surfaceKeys = ['panel', 'field', 'raised', 'bluePanel', 'greenPanel', 'warmPanel', 'purplePanel', 'redPanel'];
    const textKeys = ['text', 'muted', 'ink', 'white', 'black', 'blue', 'green', 'warm', 'purple', 'red'];
    const rule = (tag, property, key) =>
        scope + ' [' + tones + '~="' + tag + '"] { ' + property + ': ' + paint[key] + ' !important; }';
    const css = [
        scope + ' { scrollbar-color: #687889 ' + paint.panel + ' !important; }',
        scope + ' :is(input,textarea)::placeholder { color: #a6b3c1 !important; opacity: 1; }',
        scope + ' :focus-visible { outline: 2px solid #70caff !important; outline-offset: 2px; }',
        scope + ' ::selection { background-color: #275b85; color: #fff; }',
        scope + ' [' + tones + '] { transition-property: opacity, transform !important; }',
        scope + ' a[href]:is(:hover, :focus-visible):is([' + tones + '~="fg-text"], [' + tones + '~="fg-blue"]) {' +
            'text-decoration: underline; }',
        scope + ' :is([data-marker="search-form/logo"], a[href="/"][title^="Авито"]) svg + svg path:not([fill]) { fill: ' + paint.text + ' !important; }',
        scope + ' [data-marker="search-form/logo"] > span:not([class*="logo_compact-"]) > svg path:not([fill]), ' +
            scope + ' [data-marker="search-form/logo/postfix"] svg path:not([fill]) { fill: ' + paint.text + ' !important; }',
        scope + ' dialog::backdrop { background-color: rgb(8 12 18 / 70%); }',
        scope + ' [style*="--semantics-components-messenger-bubble-incoming:"] {' +
            '--semantics-components-messenger-bubble-incoming: #2c323a !important;' +
            '--semantics-components-messenger-bubble-incomingPressed: #37404a !important;' +
            '--semantics-components-messenger-bubble-sent: #21415a !important;' +
            '--semantics-components-messenger-bubble-sentPressed: #2a506c !important;' +
            '--semantics-components-messenger-bubble-platform: #243c31 !important;' +
            '--semantics-components-messenger-bubble-platformPressed: #314b3e !important; }',
        ...surfaceKeys.map(key => rule('bg-' + key, 'background-color', key)),
        ...textKeys.map(key => rule('fg-' + key, 'color', key)),
        ...sides.map(side => rule('line-' + side, 'border-' + side.toLowerCase() + '-color', 'line'))
    ].join('\n');

    // getComputedStyle normally returns sRGB. Let the browser convert modern CSS color spaces when needed.
    const cache = new Map();
    let context;
    function rgba(value) {
        if (cache.has(value)) return cache.get(value);
        let color = null;
        const rgb = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(value);
        if (rgb) {
            color = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4] ?? 1)];
        } else if (/^#[\da-f]{6}$/i.test(value)) {
            color = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)).concat(1);
        } else if (value && CSS.supports('color', value)) {
            context ??= document.createElement('canvas').getContext('2d', {willReadFrequently: true});
            if (context) {
                context.clearRect(0, 0, 1, 1);
                context.fillStyle = value;
                context.fillRect(0, 0, 1, 1);
                const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
                color = [r, g, b, a / 255];
            }
        }
        if (cache.size > 2048) cache.clear();
        cache.set(value, color);
        return color;
    }

    const colors = Object.fromEntries(Object.entries(paint).map(([key, value]) => [key, rgba(value)]));
    const luminances = new WeakMap();
    function luminance(color) {
        let value = luminances.get(color);
        if (value === undefined) {
            const [r, g, b] = color;
            const linear = v => (v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
            value = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
            luminances.set(color, value);
        }
        return value;
    }
    function blend(fg, bg) {
        if (fg[3] === 1) return fg;
        if (!bg) return null;
        return [0, 1, 2].map(i => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
    }
    function contrast(fg, bg) {
        const a = luminance(blend(fg, bg)) + 0.05;
        const b = luminance(bg) + 0.05;
        return Math.max(a, b) / Math.min(a, b);
    }
    function hue([r, g, b]) {
        if (Math.max(r, g, b) - Math.min(r, g, b) < 15) return null;
        if (g >= r && g >= b) return 'green';
        if (b >= r && b >= g) return r > g + 5 ? 'purple' : 'blue';
        return g > b + 8 ? 'warm' : 'red';
    }
    function surface(color) {
        // Keep saturated action buttons, translucent overlays and already dark surfaces.
        if (color[3] < 0.98 || Math.min(...color.slice(0, 3)) < 142 || luminance(color) < 0.42) return null;
        const tint = hue(color);
        if (tint) return tint + 'Panel';
        return color[0] >= 247 ? 'panel' : color[0] >= 214 ? 'field' : 'raised';
    }
    function textTone(fg, bg, inherited) {
        if (!fg || !bg || fg[3] < 0.08) return null;
        if (contrast(fg, bg) >= 4.5 && (!inherited || contrast(inherited, bg) >= 4.5)) return null;
        const preferred = hue(fg) || (luminance(fg) < 0.065 ? 'text' : 'muted');
        if (contrast(colors[preferred], bg) >= 4.5) return preferred;
        if (contrast(colors.ink, bg) >= 4.5) return 'ink';
        return contrast(colors.white, bg) >= 4.5 ? 'white' : 'black';
    }

    let enabled = false;
    let layoutFrame = null;
    let idleTask = null;
    let batchSize = 48;
    let menuId;
    let installedStyle = false;
    let states = new WeakMap();
    const pending = new Set();
    const walks = [];
    const filter = {acceptNode: el => el.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT};
    const rootState = {bg: colors.page, source: '', result: colors.text};
    const requestIdle = window.requestIdleCallback?.bind(window) || (callback => setTimeout(callback, 24));
    const cancelIdle = window.cancelIdleCallback?.bind(window) || clearTimeout;

    function paintLayout() {
        layoutFrame = null;
        if (!document.body) return;
        const nodes = [];
        for (const el of document.body.querySelectorAll(layoutSurfaces)) {
            if (states.has(el) || el.closest(skip)) continue;
            nodes.push(el);
            if (nodes.length === layoutLimit) break;
        }
        // Measure the shell before paint. The idle scan still handles text, borders and content.
        for (const el of nodes) if (el.hasAttribute(tones)) el.setAttribute(tones, '');
        const backgrounds = nodes.map(el => {
            const style = getComputedStyle(el);
            const background = rgba(style.backgroundColor);
            return background && style.backgroundImage === 'none' ? surface(background) : null;
        });
        nodes.forEach((el, i) => {
            if (backgrounds[i]) el.setAttribute(tones, 'bg-' + backgrounds[i]);
            else if (el.hasAttribute(tones)) el.removeAttribute(tones);
        });
    }

    function scheduleLayoutPaint() {
        if (layoutFrame === null) layoutFrame = requestAnimationFrame(paintLayout);
    }

    const bodyObserver = new MutationObserver(() => {
        if (!document.body) return;
        bodyObserver.disconnect();
        scheduleLayoutPaint();
    });

    function plan(el, parent) {
        const s = getComputedStyle(el);
        const tags = [];
        const bg = rgba(s.backgroundColor);
        const hasBackgroundImage = s.backgroundImage !== 'none';
        const bgTone = bg && !hasBackgroundImage ? surface(bg) : null;
        if (bgTone) tags.push('bg-' + bgTone);
        // A photograph or gradient supplies its own backdrop. Its original overlay text stays intact.
        let backdrop = parent.bg;
        if (hasBackgroundImage) backdrop = null;
        else if (bgTone) backdrop = colors[bgTone];
        else if (bg && bg[3] > 0) backdrop = blend(bg, parent.bg);
        const fg = rgba(s.color);
        const inherited = s.color === parent.source ? parent.result : null;
        const tone = textTone(fg, backdrop, inherited);
        if (tone) tags.push('fg-' + tone);
        for (const side of sides) {
            if (s['border' + side + 'Style'] === 'none' || s['border' + side + 'Width'] === '0px') continue;
            const border = rgba(s['border' + side + 'Color']);
            if (border && border[3] >= 0.45 && !hue(border) && luminance(border) > 0.49) tags.push('line-' + side);
        }
        states.set(el, {bg: backdrop, source: s.color, result: tone ? colors[tone] : (inherited || fg)});
        return tags.join(' ');
    }

    function scheduleScan() {
        if (idleTask === null) idleTask = requestIdle(scan, {timeout: 120});
    }

    function scan(deadline) {
        idleTask = null;
        const available = deadline && !deadline.didTimeout ? deadline.timeRemaining() : 5;
        const started = performance.now();
        for (const start of pending) {
            if (!start.isConnected || start.closest(skip)) continue;
            let parent = start.parentElement;
            while (parent && !pending.has(parent)) parent = parent.parentElement;
            if (parent) continue;
            // An unfinished walk already covers insertions beyond its current node.
            if (walks.some(walk => walk.root.contains(start) && (walk.currentNode === start ||
                (walk.currentNode.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING)))) continue;
            // A fresh scan of an ancestor also covers any unfinished work below it.
            for (let i = walks.length - 1; i >= 0; i--) {
                if (start.contains(walks[i].root)) walks.splice(i, 1);
            }
            walks.push(document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT, filter));
        }
        pending.clear();
        const nodes = [];
        const limit = Math.max(8, Math.floor(batchSize * Math.min(1, available / 5)));
        while (walks.length && nodes.length < limit) {
            const walk = walks[0];
            if (!walk.root.contains(walk.currentNode) || !walk.root.isConnected) {
                walks.shift();
                if (walk.root.isConnected) queue(walk.root);
                continue;
            }
            nodes.push(walk.currentNode);
            if (!walk.nextNode()) walks.shift();
        }
        // Clear paint tokens while keeping color transitions disabled during measurement.
        for (const el of nodes) if (el.hasAttribute(tones)) el.setAttribute(tones, '');
        const tags = nodes.map(el => plan(el, states.get(el.parentElement) || rootState));
        nodes.forEach((el, i) => {
            if (tags[i]) el.setAttribute(tones, tags[i]);
            else if (el.hasAttribute(tones)) el.removeAttribute(tones);
        });
        if (nodes.length === limit) {
            const elapsed = Math.max(1, performance.now() - started);
            batchSize = Math.max(12, Math.min(96, Math.floor(nodes.length * 5 / elapsed)));
        }
        if (walks.length || pending.size) scheduleScan();
    }
    function queue(el) {
        if (!(el instanceof Element) || el.matches(skip)) return;
        pending.add(el);
        scheduleScan();
    }

    const observer = new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'attributes') {
                const el = record.target;
                if (!el.hidden && (record.attributeName !== 'open' || el.hasAttribute('open'))) queue(el);
            } else {
                for (const node of record.addedNodes) queue(node);
            }
        }
    });

    function startScan() {
        bodyObserver.disconnect();
        if (!document.body) return;
        // Recheck the shell once after styles needed by the initial document have loaded.
        scheduleLayoutPaint();
        observer.observe(document.body, {
            childList: true, subtree: true, attributes: true,
            attributeFilter: ['hidden', 'open']
        });
        queue(document.body);
    }

    function setTheme(on) {
        setPageColors(on);
        if (enabled === on) return;
        enabled = on;
        if (on) {
            if (!installedStyle) { GM_addStyle(css); installedStyle = true; }
            document.documentElement.setAttribute(active, '');
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', startScan, {once: true});
                if (document.body) scheduleLayoutPaint();
                else bodyObserver.observe(document.documentElement, {childList: true});
            } else {
                startScan();
            }
        } else {
            document.removeEventListener('DOMContentLoaded', startScan);
            bodyObserver.disconnect();
            observer.disconnect();
            if (layoutFrame !== null) cancelAnimationFrame(layoutFrame);
            layoutFrame = null;
            if (idleTask !== null) cancelIdle(idleTask);
            idleTask = null;
            pending.clear();
            walks.length = 0;
            document.documentElement.removeAttribute(active);
            document.querySelectorAll('[' + tones + ']').forEach(el => el.removeAttribute(tones));
            states = new WeakMap();
        }
    }
    function refresh(value) {
        setTheme(value !== false);
        if (menuId !== undefined) GM_unregisterMenuCommand(menuId);
        menuId = GM_registerMenuCommand(enabled ? 'Выключить тёмную тему' : 'Включить тёмную тему', () => {
            const next = !enabled;
            GM_setValue(setting, next);
            refresh(next);
        });
    }

    // The map API lives in the page world. Keep the early theme styles in the DOM sandbox.
    function installDarkMapTiles(themeAttribute) {
        const mapSelector = '[data-marker="item-map-wrapper"] [data-marker="map-full"]';
        const paneName = 'avito-night-map-tiles';
        const tileTemplate = 'https://core-renderer-tiles.maps.yandex.net/tiles?l=map&theme=dark&scale=1&%c&%l';
        const apiUrl = /^https:\/\/(?:enterprise\.)?api-maps\.yandex\.ru\/2\.1(?:[./?]|$)/;
        const watchedMaps = new WeakSet();
        const watchedApis = new WeakSet();

        function hideGroundWhenReady(map, layer, ground) {
            const probe = new Image();

            function checkCenterTile() {
                const zoom = Math.round(map.getZoom());
                const center = map.container.getSize().map(size => size / 2);
                const tile = layer.clientPixelsToNumber(center, zoom);
                const url = layer.getTileUrl(tile, zoom);
                if (url && url !== probe.src) probe.src = url;
            }

            function hideGround() {
                // The SDK also counts transparent error placeholders as ready.
                const {readyTileNumber, totalTileNumber} = layer.getTileStatus();
                if (!totalTileNumber || readyTileNumber !== totalTileNumber) return;
                if (!probe.naturalWidth) {
                    if (probe.complete) checkCenterTile();
                    return;
                }
                ground.setAttribute('data-avito-night-native-map', '');
                layer.events.remove('tileloadchange', hideGround);
            }

            probe.onload = probe.onerror = hideGround;
            layer.events.add('tileloadchange', hideGround);
            checkCenterTile();

            return () => {
                probe.onload = probe.onerror = null;
                layer.events.remove('tileloadchange', hideGround);
                ground.removeAttribute('data-avito-night-native-map');
            };
        }

        function watchMap(api, map, container) {
            let pane;
            let layer;
            let restoreGround;

            function removeLayer() {
                restoreGround?.();
                if (layer) map.layers.remove(layer);
                if (pane) map.panes.remove(pane);
                restoreGround = layer = pane = undefined;
            }

            function apply() {
                try {
                    if (!document.documentElement.hasAttribute(themeAttribute) || map.getType() !== 'yandex#map') {
                        removeLayer();
                        return;
                    }
                    if (layer) return;

                    const ground = map.panes.get('ground');
                    const areas = map.panes.get('areas');
                    const zIndex = ground.getZIndex() + 1;
                    if (zIndex >= areas.getZIndex()) return;
                    pane = new api.pane.MovablePane(map, {zIndex, css: {pointerEvents: 'none'}});
                    map.panes.append(paneName, pane);
                    // Opaque tiles let the SDK reuse dark tiles from the previous zoom until replacements arrive.
                    const darkLayer = new api.Layer(tileTemplate, {
                        pane,
                        projection: api.projection.wgs84Mercator,
                        tileTransparent: false,
                        // Missing tiles leave the dark map background visible.
                        notFoundTile: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
                    });
                    map.layers.add(darkLayer);
                    layer = darkLayer;
                    restoreGround = hideGroundWhenReady(map, layer, ground.getElement());
                } catch {
                    removeLayer();
                }
            }

            const viewport = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                viewport.disconnect();
                theme.observe(document.documentElement, {attributes: true, attributeFilter: [themeAttribute]});
                map.events.add('typechange', apply);
                apply();
            });
            const theme = new MutationObserver(apply);
            map.events.add('destroy', () => {
                restoreGround?.();
                viewport.disconnect();
                theme.disconnect();
            });
            viewport.observe(container);
        }

        function captureMaps(api) {
            if (!api?.ready || watchedApis.has(api)) return;
            watchedApis.add(api);
            document.removeEventListener('load', onMapScriptLoad, true);

            function watchRendering() {
                if (!api.Map || !api.Layer || !api.pane?.MovablePane || !api.projection?.wgs84Mercator) return;
                const prototype = api.Map.prototype;
                const getGlobalPixelCenter = prototype.getGlobalPixelCenter;
                if (typeof getGlobalPixelCenter !== 'function') return;

                // This method is used to lay out tiles on existing maps as well as on new ones.
                Reflect.set(prototype, 'getGlobalPixelCenter', function (...args) {
                    const center = Reflect.apply(getGlobalPixelCenter, this, args);
                    if (!watchedMaps.has(this)) {
                        const container = this.container?.getParentElement?.();
                        if (container?.closest?.(mapSelector)) {
                            watchedMaps.add(this);
                            queueMicrotask(() => {
                                if (!container.isConnected) {
                                    watchedMaps.delete(this);
                                    return;
                                }
                                try { watchMap(api, this, container); } catch { /* Keep the fallback map. */ }
                            });
                        }
                    }
                    return center;
                });
            }

            if (api.Map) watchRendering();
            else api.ready(watchRendering);
        }

        function captureMapScript(script) {
            if (!(script instanceof HTMLScriptElement) || !apiUrl.test(script.src)) return;
            const namespace = new URL(script.src).searchParams.get('ns') ?? 'ymaps';
            captureMaps(window[namespace]);
        }

        function onMapScriptLoad(event) {
            captureMapScript(event.target);
        }

        document.addEventListener('load', onMapScriptLoad, true);
        captureMaps(window.ymaps);
        for (const script of document.scripts) captureMapScript(script);
    }

    const listingCss = `
    @layer avitoNightListing {
        :root[data-avito-night]:has([data-marker="item-view/title-info"]) {

            /* Эти поверхности появляются до того, как фоновый обход назначит им тона. */
            & #app div:has(.js-item-view-title-info),
            & :is(.js-item-view-title-info, .js-item-view-title-info > div, .js-item-view-main,
                .js-item-view-main > div, [data-marker="item-view/title-info"],
                [data-marker="item-view/item-price-container"], [data-marker="item-view/item-price-container"] > div:first-child,
                [data-marker="header-navigation"] + div:has(> #bx_search)) {
                background-color: ${paint.page} !important;
                transition-property: opacity, transform !important;
            }
            & :is([data-marker="item-view/title-info"], [data-marker="item-view/item-price"],
                #bx_item-price-value, [data-marker="stocks-info"]) {
                color: ${paint.text} !important;
            }

            /* Нейтральный текст и фон элементов, видимых до применения тонов. */
            & :is([data-marker="item-view/item-price-container"],
                [data-marker="item-view/item-view-contacts"], [data-marker="installments-promoblock"],
                [data-marker="item-view/seller-info"], [data-marker="item-view/item-params"]) {
                --theme-semantics-text-primary: ${paint.text} !important;
                --theme-semantics-text-secondary: ${paint.muted} !important;
                --theme-semantics-components-link-noAccent: ${paint.text} !important;
            }
            & :is([data-marker="delivery-item-condition-price-postfix"],
                [data-marker="item-popularity"] [role="presentation"],
                [data-marker="seller-info/label"]) {
                color: ${paint.text} !important;
            }

            /* Нейтральные подписи уже есть в серверной разметке объявления. */
            & [data-marker="safedeal-item-card"] :is(p, p > span, p del),
            & [data-marker="item-gallery/fmp-flag"] [style*="--module-spacer-column-gap:"] > div > span,
            & [data-marker="item-view/seller-info"] :is(p, .seller-info-rating > span) {
                color: ${paint.muted} !important;
                transition-property: opacity, transform !important;
            }

            & [data-marker="item-view/campaign"],
            & [data-marker="item-view/seller-info"] :is([data-marker="rating-caption/rating"], a[href]:not([data-marker])) {
                &, & span {
                    color: ${paint.text} !important;
                    transition-property: opacity, transform !important;
                }

                &:is(:hover, :focus-visible) {
                    &, & span { color: ${paint.blue} !important; }
                }
            }

            & [data-marker="item-description/cashback-badge"] {
                --badge-bg: ${paint.bluePanel} !important;
                --badge-text-color: ${paint.text} !important;
                --badge-icon-color: ${paint.blue} !important;
            }

            /* Сохраняем цветные промоплашки и переоформляем нейтральные, включая «Авито Гарантию». */
            & :is([data-marker="badge-2563"], [data-marker^="badge-"][style*="--badge-bgcolor:#f2f1f0" i]) {
                --badge-bgcolor: ${paint.field} !important;
                --badge-hover-bgcolor: ${paint.raised} !important;
                --badge-font-color: ${paint.text} !important;
                transition-property: opacity, transform !important;
            }

            & :is(label[data-marker^="multi-item-chips/option"] > input[type="radio"] + span,
                [data-marker="item-view/seller-info"] button[data-marker^="badgeBar/option/"]) {
                background-color: ${paint.field} !important;
                color: ${paint.text} !important;
                transition-property: opacity, transform !important;
            }
            & :is(label[data-marker^="multi-item-chips/option"] > input[type="radio"]:enabled + span,
                [data-marker="item-view/seller-info"] button[data-marker^="badgeBar/option/"]:enabled):hover {
                background-color: ${paint.raised} !important;
            }
            & label[data-marker^="multi-item-chips/option"] > input[type="radio"] {
                &:disabled + span { color: ${paint.muted} !important; }
                &:checked + span { border-color: ${paint.blue} !important; }
                &:focus-visible + span { outline: 2px solid ${paint.blue}; outline-offset: 2px; }
            }

            /* Единый фон за колонками, характеристиками и описанием. */
            & :is(main, article, section, aside, div)[data-avito-night-tones~="bg-panel"]:has(
                [data-marker="item-view/title-info"], [data-marker="item-view/main-gallery"],
                [data-marker="item-view/item-price"], [data-marker="item-view/item-params"],
                [data-marker="item-view/item-description"], [data-marker="item-view/seller-info"],
                [data-marker="search-form"], [data-marker="search-form/logo"]
            ),
            & :is([data-marker="item-navigation"], [data-marker="header-navigation"],
                [data-marker="item-view/item-view-contacts"], [data-marker="item-view/item-params"],
                [data-marker="item-view/item-description"], [data-marker="item-view/seller-info"]) {
                background-color: #181b20 !important;
            }

            /* Отдельный графитовый фон под главным фото. */
            & [data-marker="item-view/main-gallery"] {
                background-color: #181b20 !important;
            }
            & #gallery-slider,
            & #gallery-slider :is(button:has(img), span[style*="--aspect-ratio"]),
            & #gallery-slider :is(div,li)[data-avito-night-tones~="bg-panel"]:has(img),
            & [data-marker="item-view/main-gallery"] [role="option"] button,
            & [data-marker="item-view/main-gallery"]:not(:has(#gallery-slider))
                button:has(img):not([role="option"] *) {
                background-color: #29313b !important;
            }

            /* При открытии Avito добавляет крестик и задаёт белый фон внешнему слою. */
            & [data-marker="item-view/main-gallery"] > div:has(
                > div > button > svg[fill="black"][viewBox="0 0 24 24"]
            ) {
                background-color: ${paint.page} !important;

                /* Название уже есть, когда панель ещё ждёт кнопки покупки и избранного. */
                & > div > div:has([data-marker="item-view/title-info"],
                    [data-marker="item-view/favorite-button"], [data-marker^="delivery-item-button-"]) {
                    &, & > div {
                        background-color: ${paint.page} !important;
                        transition-property: opacity, transform !important;
                    }
                }

                & [data-marker="item-view/favorite-button"] {
                    background-color: ${paint.field} !important;
                    transition-property: opacity, transform !important;

                    &:is(:hover, :focus-visible) {
                        background-color: ${paint.raised} !important;
                    }
                }
            }

            /* У крестика полноэкранного просмотра жёстко задан чёрный fill. */
            & [data-marker="item-view/main-gallery"] > div > div > button
                > svg[fill="black"] :is(path, use)[fill="black"] {
                fill: ${paint.text} !important;
            }

            /* Яндекс Карты 2.1: плитки находятся в отдельном слое под метками и кнопками. */
            & [data-marker="item-map-wrapper"] [data-marker="map-full"] ymaps[class*="-ground-pane"] {
                filter: invert(1) hue-rotate(180deg) saturate(.72) contrast(.82) brightness(1.16);
            }
            & [data-marker="item-map-wrapper"] [data-marker="map-full"] ymaps[data-avito-night-native-map] {
                opacity: 0 !important;
            }
            & [data-marker="item-map-wrapper"] [data-marker="map-full"] ymaps[class*="-map-bg"] {
                background: #2b364a !important;
            }

            /* Псевдоэлементы используют эти цвета для фона и разделителя на всю ширину окна. */
            & [style*="--item-header-navbar-right-width:"] [aria-hidden] > div > div:has(
                [data-marker="item-view/favorite-button"], [data-marker^="delivery-item-button-"]
            ) {
                --theme-semantics-bg-page: ${paint.panel} !important;
                --theme-semantics-divider-default: ${paint.line} !important;
                background-color: ${paint.panel} !important;
            }

            /* Кнопки покупки в основной и закреплённой панелях. */
            & :is([data-marker="delivery-item-button-main"], [data-marker="delivery-item-button-cart"],
                    [data-marker="delivery-item-button-cnc"]):not(:disabled, [aria-disabled="true"]) {
                background-color: #7042a8 !important;
                transition-property: opacity, transform !important;

                &:is(:hover, :focus-visible) {
                    background-color: #8050bb !important;
                }
                &, & :is(span, p, svg) {
                    color: #fff !important;
                    -webkit-text-fill-color: currentColor !important;
                }
                & svg[style*="--ds-icon-mask-url"] {
                    background-color: currentColor !important;
                }
            }

            & :is([data-marker="item-phone-button/card"], [data-marker="messenger-button/button"]) {
                background-color: #2a3038 !important;
                transition-property: opacity, transform !important;

                &:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) {
                    background-color: #353c46 !important;
                }
                &, & span {
                    color: #edf0f4 !important;
                    -webkit-text-fill-color: currentColor !important;
                }
            }

            /* Ссылки в доставке, описании и блоке продавца. */
            & :is([data-marker="item-view/item-view-contacts"], [data-marker="safedeal-item-card"],
                [data-marker="item-view/seller-info"])
                :is([data-marker="delivery/landing"], [data-marker="favorite-seller-subscription-button"]),
            & :is(#bx_item-description, [data-marker="item-view/item-description"]) :is(a, button, [role="button"]),
            & [data-marker="item-view/item-params"] a[href] {
                &, & :is(span, p) {
                    color: #88cbff !important;
                    -webkit-text-fill-color: currentColor !important;
                }
                &:hover { text-decoration: underline; }
            }

            /* Переключатель срока, шкала будущих платежей и значок справки. */
            & [data-marker="installments-promoblock"] {
                & > div > div:first-child:empty {
                    background-color: ${paint.field} !important;
                    transition-property: opacity, transform !important;
                }
                & > div > div :is(h2, h3, h4, p),
                & [role="heading"] {
                    color: ${paint.text} !important;
                }
                & label > input[type="radio"] + span {
                    background-color: #3a434f !important;
                    transition-property: opacity, transform !important;

                    &, & span {
                        color: #edf0f4 !important;
                        -webkit-text-fill-color: currentColor !important;
                    }
                }
                & label:hover > input[type="radio"]:not(:checked) + span {
                    background-color: #475464 !important;
                }
                & label > input[type="radio"]:checked + span {
                    background-color: #244e70 !important;
                }
                & label > input[type="radio"]:focus-visible + span {
                    outline: 2px solid #81caff !important;
                    outline-offset: 2px;
                }

                & [style*="height"] > span[style*="background"]:is(
                    [data-avito-night-tones~="bg-panel"],
                    [data-avito-night-tones~="bg-field"],
                    [data-avito-night-tones~="bg-raised"]
                ) {
                    background-color: #788698 !important;
                }
                & svg[data-marker="installments-promoblock/help-icon"][style*="--ds-icon-mask-url"] {
                    background-color: #b4beca !important;
                }
            }
        }
    }
`;
    const header = ':is(header, [role="banner"], [data-marker="header/navbar"], [data-marker="layout/header-wrapper"])';
    const actions = header + ' a:is([href$="/additem"], [href$="/additem/"], [href*="/additem?"], [href$="/profile"], [href$="/profile/"], [href*="/profile?"])';
    const nav = '[data-marker="header/navbar"] ul > li';
    const city = '[data-marker="search-form/change-location"]';
    const searchButtons = ':is([data-marker^="top-rubricator/all-categories"], [data-marker="search-form/submit-button"]):not(:disabled, [aria-disabled="true"])';

    const input = ':is(input[data-marker="search-form/suggest/input"], input[placeholder^="Поиск по объявлениям"], [data-marker="search-form"] input[name="q"])';
    const shell = ':is([data-marker="search-form/suggest"], label:has(' + input + '))';
    const field = ':is(' + shell + ', ' + input + ', ' + shell + ' :is(div, span):has(input))';

    const titles = ':is([data-marker="item-title"], [data-marker="item/title"], [data-marker="item"] :is(h2,h3), :is(h2,h3)[itemprop="name"] a)';
    const business = ':is(a[href*="/business360"], [aria-label="Искать в Бизнес 360" i], [title="Искать в Бизнес 360" i]):not(header *, nav *, footer *, [role="banner"] *, [data-marker="header/navbar"] *, :has(h2,h3,picture))';
    const words = ':where(a, span, p, div, b, strong, em, h2, h3, svg):not([data-marker*="badge" i], [data-marker*="badge" i] *, [data-marker*="price" i], [data-marker*="price" i] *)';
    const icons = ':is(' + shell + ', ' + actions + ', ' + city + ', ' + business + ')';

    function lettering(target, color) {
        return `
            ${scope} :is(${target}), ${scope} :is(${target}) ${words} {
                color: ${color} !important;
                -webkit-text-fill-color: currentColor !important;
                transition-property: opacity, transform !important;
            }`;
    }

    const controlsCss = `
        @layer avitoNightControls {
            ${lettering(nav, '#c6d0dc')}
            ${lettering(actions + ', ' + city + ', ' + shell + ', ' + input + ', ' + business, '#edf0f4')}
            ${lettering(titles, '#a8d7ff')}
            ${lettering(searchButtons, '#fff')}

            ${scope} [data-marker="catalog-serp"] [data-marker="item"]:is(:hover, :focus-within)::before {
                background-color: #2a3038 !important;
            }

            ${scope} :is([data-marker="item-view/favorite-button"], [data-marker="favorites-add"],
                [data-marker="favorites-remove"],
                [data-marker="bx-recommendations-block-item"] :is([data-marker="favorite"],
                    [data-marker="more-action-tooltip/button"])) {
                --av-icon: #dce7f3;

                &:is([data-is-favorite="true"], [aria-pressed="true"], [data-state="filled"],
                    [data-marker="favorites-remove"], [aria-label^="Удалить из избранного"]) {
                    --av-icon: #ff7891;
                }
                &, & svg {
                    color: var(--av-icon) !important;
                }
                & svg path:is([stroke], [stroke-width]):not([stroke="none" i]) {
                    stroke: var(--av-icon) !important;
                }
                & svg :is(path, circle)[fill]:not([fill="none" i]),
                & svg:not([fill]) path:not([fill]):not([stroke]) {
                    fill: var(--av-icon) !important;
                }
                & svg[style*="--ds-icon-mask-url"] {
                    background-color: var(--av-icon) !important;
                }
            }

            ${scope} ${searchButtons} {
                background-color: #00669a !important;
                transition-property: opacity, transform !important;
            }

            ${scope} ${searchButtons}:is(:hover, :focus-visible) {
                background-color: #0876ad !important;
            }

            ${scope} ${actions}, ${scope} ${city}, ${scope} ${city} :is(a, button, [role="button"]) {
                background-color: transparent !important;
                background-image: none !important;
            }

            ${scope} ${field}, ${scope} ${business} {
                background-color: #2a3038 !important;
                background-image: none !important;
                transition-property: opacity, transform !important;
            }

            ${scope} ${field}::before, ${scope} ${field}::after,
            ${scope} ${business}::before, ${scope} ${business}::after {
                background-color: transparent !important;
                background-image: none !important;
                transition-property: opacity, transform !important;
            }

            ${scope} ${input} {
                caret-color: #edf0f4 !important;
            }

            ${scope} ${input}::placeholder {
                color: #aebbc9 !important;
                -webkit-text-fill-color: #aebbc9 !important;
                opacity: 1 !important;
            }

            ${scope} ${input}:-webkit-autofill {
                -webkit-box-shadow: 0 0 0 1000px #2a3038 inset !important;
                -webkit-text-fill-color: #edf0f4 !important;
            }

            ${scope} ${icons} svg[style*="--ds-icon-mask-url"] {
                background-color: currentColor !important;
                mask: var(--ds-icon-mask-url) center / contain no-repeat !important;
            }

            ${scope} ${icons} :is(svg:not([fill]), [fill="black" i], [fill="#000" i], [fill="#000000" i]) {
                fill: currentColor !important;
            }

            ${scope} ${icons} :is([stroke="black" i], [stroke="#000" i], [stroke="#000000" i]) {
                stroke: currentColor !important;
            }
        }
    `;

    const accountCss = `
        @layer avitoNightAccount {
            ${scope} messenger-mfe-minimessenger msgr-reset[class*="messenger-mini-mode-app-layout"] {
                background-color: ${paint.panel} !important;
                color: ${paint.text} !important;
            }

            ${lettering('[data-marker="mini-messenger"] :is([data-marker="unreadCounter/title"], [elementtiming="msg.mini.header"])', paint.text)}

            ${scope} [data-marker^="mini-messenger/"] svg:is([data-icon-name="arrowup"], [data-icon-name="arrowdown"])[style*="--ds-icon-mask-url"] {
                --ds-icon-color: ${paint.text} !important;
                --ds-icon-colorHover: ${paint.text} !important;
            }

            ${scope}:has(.js-sidebar-menu-list-item-link) {
                & a.js-sidebar-menu-list-item-link[href]:not([aria-current="page"]) {
                    color: ${paint.blue} !important;

                    &:is(:hover, :focus-visible) {
                        color: ${paint.text} !important;
                        text-decoration: underline;
                    }
                }

                & [data-marker="sx-banners/surface"] [style*="--beduin-gradient: linear-gradient("] {
                    --beduin-gradient: linear-gradient(90deg, ${paint.bluePanel} 10%, ${paint.greenPanel} 90%) !important;
                }

                & [data-marker^="item-info/"] svg[data-icon-name][style*="--ds-icon-color:#000000"] {
                    --ds-icon-color: ${paint.muted} !important;
                    --ds-icon-colorHover: ${paint.text} !important;
                }
            }
        }
    `;

    const catalogSidebar = ':is([data-marker="search-filters"], [class*="sideCatalog-"]:has([data-marker="rubricator"], [data-marker="search-filters"]))';
    const filterInput = 'input:is(:not([type]), [type="text"], [type="search"], [type="number"])';
    const filterField = 'label:has(' + filterInput + '[data-marker$="/input"])';
    const filterToggle = ':is(input:is([type="checkbox"], [type="radio"])[data-marker$="/toggle"], label[role="checkbox"] input[type="checkbox"])';
    const filterRadio = 'label:where([data-marker*="/option("], [role="group"] label) > input[type="radio"]';

    const catalogCss = `
        @layer avitoNightCatalog {
            /* Авито показывает светлую фоновую графику в пустых блоках загрузки. */
            ${scope} :is(${catalogSidebar}, [class^="singlePageWrapper-"])
                div[class^="root-"][class*=" loading-"]:empty {
                filter: brightness(.28) !important;
                animation: none !important;
            }

            ${scope} [class^="singlePageWrapper-"] > [class^="theme-"] > :is([class^="header-"], [class^="center-"]),
            ${scope} [class^="singlePageWrapper-"] :is([class^="topPanel-"], [class*=" serpNavigationWrapper-"]),
            ${scope} :is([class*=" searchDesign2023-"], [elementtiming="bx.catalog.container"], #bx_recommendations) {
                background-color: ${paint.panel} !important;
                color: ${paint.text} !important;
            }

            /* До загрузки Avito выводит span, который затем заменяет изображением. */
            ${scope} [data-marker="category-widget/image-link"] :is(span, img)[class*="img__placeholder-"] {
                background-color: ${paint.field} !important;
            }

            ${scope} [class^="singlePageWrapper-"] h1 {
                color: ${paint.text} !important;
            }

            ${scope} [data-marker^="visual-rubricator/block-"] {
                background-color: ${paint.field} !important;

                &:is(:hover, :focus-visible) {
                    background-color: ${paint.raised} !important;
                }

                &, & ${controlText} {
                    color: ${paint.text} !important;
                }
            }

            ${scope} [data-marker="promo-widget"] [class*="root_preset_warmGray-"] {
                & > [class*="background_color-"] {
                    background-color: ${paint.field} !important;
                }

                & > [class^="content-"] :where(h2, h3, h4, p) {
                    color: ${paint.text} !important;
                }
            }

            ${scope} [data-marker="more-popup"]:has([data-rubricator-scrollable]) {
                & [role="region"] > div:has([data-rubricator-scrollable]) {
                    background-color: ${paint.panel} !important;
                }

                & [data-marker^="top-rubricator/root-category-"] {
                    background-color: transparent !important;
                    transition-property: opacity, transform !important;

                    &[aria-checked="true"] { background-color: ${paint.field} !important; }
                    &:is(:hover, :focus-visible) { background-color: ${paint.raised} !important; }
                }

                & :is([data-marker^="top-rubricator/root-category-"], [data-rubricator-scrollable])
                    :where(a, button, p, h2, h3, h4, h5, span):not([class*="badge" i], [class*="badge" i] *) {
                    color: ${paint.text} !important;
                    -webkit-text-fill-color: currentColor !important;
                    transition-property: opacity, transform !important;
                }

                & [data-rubricator-scrollable] a:is(:hover, :focus-visible),
                & [data-rubricator-scrollable] a:is(:hover, :focus-visible) span {
                    color: ${paint.blue} !important;
                }
            }

            ${scope} a:is([data-marker="category-widget/title-link"], [data-marker="category-widget/sliced-link"],
                [data-marker^="category/["], [data-marker^="category["]) {
                &:is(:hover, :focus-visible) {
                    --avito-category-link-color: ${paint.blue};
                }

                &, & ${controlText} {
                    color: var(--avito-category-link-color, ${paint.text}) !important;
                    -webkit-text-fill-color: currentColor !important;
                    transition-property: opacity, transform !important;
                }
            }

            /* Правила действуют при появлении панели, до фонового обхода DOM. */
            ${scope} ${catalogSidebar} {
                background-color: ${paint.panel} !important;
                accent-color: #3589bf;

                & :where(a, label, legend, p, span, strong, h2, h3, h4, h5, input, select,
                    label:is([role="checkbox"], [role="radio"]) > div + div,
                    label:is([role="checkbox"], [role="radio"]) > div + div div):not([class*="badge" i], [class*="badge" i] *) {
                    color: ${paint.text} !important;
                    -webkit-text-fill-color: currentColor !important;
                    transition-property: opacity, transform !important;
                }

                & a[href], & a[href] span {
                    color: ${paint.blue} !important;
                }
                & a[href]:is(:hover, :focus-visible) { text-decoration: underline; }

                & :is(select, ${filterInput}, ${filterField}, [role="combobox"][data-marker],
                    [data-marker="geoFilters/select"], [data-marker="minimap-banner"]) {
                    background-color: ${paint.field} !important;
                    border-color: ${paint.line} !important;
                    transition-property: opacity, transform !important;
                }
                & ${filterField}:focus-within {
                    border-color: ${paint.blue} !important;
                }
                & ${filterField} ${filterInput} {
                    background-color: transparent !important;
                }
                & ${filterToggle} + div,
                & ${filterRadio} + span {
                    background-color: ${paint.field} !important;
                    border-color: #687889 !important;
                    transition-property: opacity, transform !important;
                }
                & label:hover ${filterToggle}:not(:checked, :disabled) + div,
                & label:hover > input[type="radio"]:not(:checked, :disabled) + span {
                    background-color: ${paint.raised} !important;
                }
                & ${filterToggle}:checked + div,
                & ${filterRadio}:checked + span {
                    background-color: #245578 !important;
                }
                & ${filterToggle}:focus-visible + div,
                & ${filterRadio}:focus-visible + span {
                    outline: 2px solid ${paint.blue} !important;
                    outline-offset: 2px;
                }
            }

            ${scope} [data-marker="view-change"] svg[style*="--ds-icon-mask-url"] {
                --ds-icon-color: ${paint.muted} !important;
                --ds-icon-colorHover: ${paint.text} !important;

                &[data-marker$="/icon-active"] {
                    --ds-icon-color: ${paint.blue} !important;
                }
            }

            ${lettering('[data-marker="breadcrumbs"]', paint.muted)}
            ${lettering('[data-marker="filters/localPriority/localPriority"], [data-marker="sort/title"], [data-marker="subscribe-search/save"]', paint.text)}
            ${scope} input[data-marker="filters/localPriority/toggle"] + div {
                background-color: ${paint.field} !important;
                transition-property: opacity, transform !important;

                & > span {
                    background-color: ${paint.muted} !important;
                    transition-property: transform !important;
                }
            }
            ${scope} input[data-marker="filters/localPriority/toggle"]:checked + div {
                background-color: #245578 !important;

                & > span { background-color: ${paint.text} !important; }
            }
            ${scope} input[data-marker="filters/localPriority/toggle"]:focus-visible + div {
                outline: 2px solid ${paint.blue};
                outline-offset: 2px;
            }

            ${scope} :is([data-marker="item"], #bx_recommendations) {
                & :is([data-marker="item-location"], [data-marker="seller-rating/score"],
                    [data-marker="seller-info/summary"], [data-marker="seller-info/score"]) {
                    &, & span { color: ${paint.text} !important; }
                }

                /* В серверной разметке имя продавца без data-marker получает чёрный цвет inline. */
                & :is([data-marker="seller-info/name"], [class^="sellerInfo-"] > [class^="userInfoStep-"]) a {
                    &, & :is(p, span) {
                        color: ${paint.text} !important;
                        transition-property: opacity, transform !important;
                    }
                    &:is(:hover, :focus-visible) {
                        &, & :is(p, span) { color: ${paint.blue} !important; }
                    }
                }

                & [class^="bottomBlock-"] :is(p[style*="--module-max-lines-size:"], span[class^="noAccent-"]),
                & [class^="listMiddleBlock-"] > [class^="ivaItemRedesign-"] > [class*=" rootRedesign-"] > p {
                    color: ${paint.muted} !important;
                    transition-property: opacity, transform !important;
                }

                /* Плашки используют разные светлые заливки до и после загрузки данных. */
                & [data-marker^="badge-title-"][style*="background-color:#ccecff" i] {
                    background-color: ${paint.bluePanel} !important;
                    color: ${paint.text} !important;
                }
                & :is([data-marker="iva-item/2558"], [data-marker="item/bonus-cashback"]) {
                    & > [class^="paint-"] { background-color: ${paint.bluePanel} !important; }
                    & > [class^="content-"] { color: ${paint.text} !important; }
                }

                /* Выделение продвижения отрисовано отдельно от текста цены. */
                & div:has(> [class^="yellowHighlight-"]) {
                    --avito-catalog-price-ink: ${paint.ink};

                    & > [class^="yellowHighlight-"] {
                        background-color: #ffe282 !important;
                        border-radius: 4px;
                    }
                }
                & :is([data-marker="item-price"], [data-marker="item-price-value"]),
                & :is([data-marker="item-price"], [data-marker="item-price-value"]) :where(strong, span) {
                    color: var(--avito-catalog-price-ink, ${paint.text}) !important;
                    -webkit-text-fill-color: currentColor !important;
                    transition-property: opacity, transform !important;
                }
                & [data-marker="old-price-value"] {
                    color: ${paint.muted} !important;
                    -webkit-text-fill-color: currentColor !important;
                }
                & svg[data-marker^="saleIcon/"][style*="--ds-icon-mask-url"] {
                    --ds-icon-color: ${paint.muted} !important;
                    --ds-icon-colorHover: ${paint.text} !important;
                }

                &:is(:hover, :focus-within) {
                    --avito-catalog-action-surface: ${paint.field};
                }
                & [class^="actions-"]:has(> [class^="actionsGrid-"])::before {
                    background-color: var(--avito-catalog-action-surface, ${paint.panel}) !important;
                    box-shadow: 0 0 4px 8px var(--avito-catalog-action-surface, ${paint.panel}) !important;
                }
                & [data-marker="new-cars-leadgen-form/recall-button"] {
                    background-color: #7042a8 !important;
                    transition-property: opacity, transform !important;

                    &:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"]) {
                        background-color: #8050bb !important;
                    }
                    &, & span {
                        color: #fff !important;
                        -webkit-text-fill-color: currentColor !important;
                    }
                }
            }
        }
    `;

    function init() {
        GM_addStyle(listingCss);
        GM_addStyle(controlsCss);
        GM_addStyle(accountCss);
        GM_addStyle(catalogCss);
        refresh(GM_getValue(setting, true));
        GM_addValueChangeListener(setting, (_key, _old, value, remote) => {
            if (remote) refresh(value);
        });
        installMapBridge();
    }

    function installMapBridge() {
        if (!/_\d+\/?$/.test(location.pathname)) {
            window.navigation?.addEventListener('navigatesuccess', installMapBridge);
            return;
        }
        window.navigation?.removeEventListener('navigatesuccess', installMapBridge);
        GM_addElement(document.head || document.documentElement, 'script', {
            textContent: `(${installDarkMapTiles})(${JSON.stringify(active)})`
        })?.remove();
    }
    if (document.documentElement) init();
    else {
        const ready = new MutationObserver(() => {
            if (document.documentElement) { ready.disconnect(); init(); }
        });
        ready.observe(document, {childList: true});
    }
})();
