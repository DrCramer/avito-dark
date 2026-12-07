// ==UserScript==
// @name         Авито — тёмная тема
// @namespace    local.avito.theme
// @version      1.5.1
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
    const scope = ':root[' + active + ']';
    const controlText = ':where(div, span, p, small, strong, h1, h2, h3, h4, h5, h6)';
    const paint = {
        page: pageColor, panel: panelColor, field: fieldColor, raised: '#353c46',
        bluePanel: '#203749', greenPanel: '#213a30',
        text: textColor, muted: '#b4beca', ink: '#101418', blue: '#81caff', line: '#47525f'
    };
    let enabled = false;
    let menuId;

    function setTheme(on) {
        setPageColors(on);
        enabled = on;
        document.documentElement.toggleAttribute(active, on);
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

    const baseCss = `
        @layer avitoNightBase {
            ${scope} {
                scrollbar-color: #687889 ${paint.panel} !important;
            }

            /* Повторяем значения в местах, где Авито объявляет отдельную тему. */
            ${scope}, ${scope} :where(#app > div > div, [class^="theme-"], [class*=" theme-"],
                [style*="--theme-semantics-text-primary:"], [style*="--theme-semantics-bg-page:"],
                messenger-mfe-minimessenger, msgr-reset) {
                --theme-semantics-bg-page: ${paint.page} !important;
                --theme-semantics-text-primary: ${paint.text} !important;
                --theme-semantics-text-secondary: ${paint.muted} !important;
                --theme-semantics-components-link-noAccent: ${paint.text} !important;
                --theme-semantics-divider-default: ${paint.line} !important;
                --theme-semantics-components-skeleton-start: ${paint.field} !important;
            }

            ${scope} :is([data-marker="layout/header-wrapper"], [data-marker="header-navigation"],
                [data-marker="search-form"], [data-marker="footer"], [data-marker="search-filters"],
                [role="dialog"]:not(:has([data-marker="item-view/main-gallery"])),
                dialog:not(:has([data-marker="item-view/main-gallery"]))) {
                background-color: ${paint.panel} !important;
                color: ${paint.text} !important;
            }

            ${scope} :where([data-marker="page-title"], [data-marker="footer"],
                [data-marker="header/login-button"], [data-marker="header/menu-profile"]) {
                &, & :where(a, span, p, h1, h2, h3) { color: ${paint.text} !important; }
                & a:is(:hover, :focus-visible), & a:is(:hover, :focus-visible) span {
                    color: ${paint.blue} !important;
                }
            }

            ${scope} [data-marker="cookie-consent"] {
                background-color: ${paint.panel} !important;
                &, & :where(p, span, a) { color: ${paint.text} !important; }
                & a[href] { color: ${paint.blue} !important; }
                & button[data-marker^="cookie-consent/button"] {
                    background-color: ${paint.field} !important;
                    color: ${paint.text} !important;
                    transition-property: opacity, transform !important;

                    &:is(:hover, :focus-visible) { background-color: ${paint.raised} !important; }
                }
            }

            ${scope} :is(input, textarea)::placeholder {
                color: #a6b3c1 !important;
                opacity: 1;
            }

            ${scope} :focus-visible {
                outline: 2px solid #70caff !important;
                outline-offset: 2px;
            }

            ${scope} ::selection { background-color: #275b85; color: #fff; }
            ${scope} dialog::backdrop { background-color: rgb(8 12 18 / 70%); }

            ${scope} :is([data-marker="search-form/logo"], a[href="/"][title^="Авито"])
                svg + svg path:not([fill]),
            ${scope} [data-marker="search-form/logo"] > span:not([class*="logo_compact-"])
                > svg path:not([fill]),
            ${scope} [data-marker="search-form/logo/postfix"] svg path:not([fill]) {
                fill: ${paint.text} !important;
            }
        }
    `;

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

            /* Оболочки объявления и серверные заглушки. */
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

            /* Семантические цвета компонентов объявления. */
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
            & :is([data-marker="item-navigation"], [data-marker="header-navigation"],
                [data-marker="item-view/item-view-contacts"], [data-marker="item-view/item-params"],
                [data-marker="item-view/item-description"], [data-marker="item-view/seller-info"]) {
                background-color: ${paint.page} !important;
            }

            & :is([data-marker="item-view/item-params"], [data-marker="item-view/item-description"],
                [data-marker="item-map-wrapper"], [data-marker="icebreakers/title"]) {
                &, & :where(h2, h3, ul, li, p) { color: ${paint.text} !important; }
            }
            & [data-marker="item-view/item-params"] li > span:first-child,
            & [data-marker^="seo-navigation/seo-tags_link"]:not(:hover, :focus-within) {
                color: ${paint.muted} !important;
            }
            & [data-marker^="seo-navigation/seo-tags_link"]:is(:hover, :focus-within) {
                color: ${paint.blue} !important;
            }
            & :is(button[data-marker^="map-zoom-button_"], button[data-marker="map-my-geolocation"],
                [data-marker="item-view/abuse-button"], label[data-marker="icebreakers"]) {
                background-color: ${paint.field} !important;
                border-color: ${paint.line} !important;
                color: ${paint.text} !important;
                transition-property: opacity, transform !important;

                &:is(:hover, :focus-within) { background-color: ${paint.raised} !important; }
                & :where(span, textarea) { color: ${paint.text} !important; }
            }
            & textarea[data-marker="icebreakers/textarea"] {
                background-color: transparent !important;
            }

            /* Отдельный графитовый фон под главным фото. */
            & [data-marker="item-view/main-gallery"] {
                background-color: #181b20 !important;
            }
            & #gallery-slider,
            & #gallery-slider :is(button:has(img), span[style*="--aspect-ratio"]),
            & #gallery-slider :is(div, li):has(> img),
            & [data-marker="item-view/main-gallery"] :is([role="option"] button, span.bd116166030ca556),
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
            & [data-marker="map-full"] div:has(> button[data-marker^="map-zoom-button_"]) {
                background-color: ${paint.panel} !important;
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
                    [style*="#f2f1f0" i], [style*="#f5f5f5" i], [style*="#e0e0e0" i], [style*="#e8e8e8" i],
                    [style*="rgb(242, 241, 240)"], [style*="rgb(224, 224, 224)"],
                    [style*="var(--theme-semantics-divider-default)"]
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

    const searchForm = '[data-marker="search-form"]';
    const searchInput = 'input:is([data-marker="search-form/suggest/input"], [name="q"], [placeholder^="Поиск по объявлениям"])';
    const input = searchForm + ' ' + searchInput;
    const searchShell = ':is([data-marker="search-form/suggest"], label:has(> ' + searchInput + '))';
    const shell = searchForm + ' ' + searchShell;
    const field = searchForm + ' :is(' + searchShell + ', ' + searchInput +
        ', [data-marker="search-form/suggest"] > :is(div, span):has(> ' + searchInput + '))';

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
        @layer avitoNightListing, avitoNightControls, avitoNightAccount, avitoNightCatalog, avitoNightBase;
        @layer avitoNightControls {
            ${lettering(nav, '#c6d0dc')}
            ${lettering(actions + ', ' + city + ', ' + business, '#edf0f4')}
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
            ${scope} ${shell} :where(span, svg), ${scope} ${input} {
                color: ${paint.text} !important;
                -webkit-text-fill-color: currentColor !important;
            }

            ${scope} ${shell} {
                border-color: ${paint.line} !important;
            }
            ${scope} ${shell}:focus-within {
                border-color: ${paint.blue} !important;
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
            ${scope} [style*="--semantics-components-messenger-bubble-incoming:"] {
                --semantics-components-messenger-bubble-incoming: #2c323a !important;
                --semantics-components-messenger-bubble-incomingPressed: #37404a !important;
                --semantics-components-messenger-bubble-sent: #21415a !important;
                --semantics-components-messenger-bubble-sentPressed: #2a506c !important;
                --semantics-components-messenger-bubble-platform: #243c31 !important;
                --semantics-components-messenger-bubble-platformPressed: #314b3e !important;
            }

            ${scope} :is(messenger-mfe-minimessenger, msgr-reset, [data-marker^="messenger/"],
                [data-marker="mini-messenger"]) :where(input:not([type="file"], [type="hidden"]),
                textarea, [contenteditable="true"][role="textbox"]) {
                background-color: ${paint.field} !important;
                color: ${paint.text} !important;
                border-color: ${paint.line} !important;
            }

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
                & :where(.js-sidebar-menu-list-item-link[aria-current="page"], [data-marker^="item-info/"]) {
                    color: ${paint.text} !important;
                }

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

            ${scope} [data-marker="visual-rubricator"] [class^="modal-"][class*=" modal_width_responsive-"] {
                background-color: ${paint.panel} !important;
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
                    color: ${paint.text} !important;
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
                [data-marker^="category/["], [data-marker^="category["], [data-marker^="all-categories-popup/"]) {
                &:is(:hover, :focus-visible) {
                    --avito-category-link-color: ${paint.blue};
                }

                &, & ${controlText} {
                    color: var(--avito-category-link-color, ${paint.text}) !important;
                    -webkit-text-fill-color: currentColor !important;
                    transition-property: opacity, transform !important;
                }
            }

            /* Панель фильтров, включая элементы, появившиеся после поиска. */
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

    let listingStyle;
    let mapBridgeInstalled = false;

    function init() {
        GM_addStyle(controlsCss);
        GM_addStyle(accountCss);
        GM_addStyle(catalogCss);
        GM_addStyle(baseCss);
        refresh(GM_getValue(setting, true));
        GM_addValueChangeListener(setting, (_key, _old, value, remote) => {
            if (remote) refresh(value);
        });
        syncListing();
        if (window.navigation) window.navigation.addEventListener('currententrychange', syncListing);
        else window.addEventListener('popstate', syncListing);
    }

    function syncListing() {
        if (!/_\d+\/?$/.test(location.pathname)) {
            listingStyle?.remove();
            listingStyle = undefined;
            return;
        }
        listingStyle ??= GM_addStyle(listingCss);
        if (mapBridgeInstalled) return;
        mapBridgeInstalled = true;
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
