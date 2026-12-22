/**
 * YS CHAT Widgets — 前端互動（vanilla JS）
 *
 * 兩種點擊模式：
 * - redirect：App 為純 <a> 錨點，點擊直接開啟（預設）。
 * - popup：桌機點擊在「widget 同側角落」彈出 QR Code 卡片（與傳統
 *   click-to-chat 外掛相同的角落彈窗，非全螢幕置中）— QR 由本地 JS
 *   生成，零 iframe、零外部請求；手機仍直接開啟連結。
 *
 * 卡片樣式全部 inline（不依賴 CSS 檔）— 避免 CDN 快取舊樣式造成跑版。
 * 本檔不做任何自動導向、不自動開任何視窗 — 一切都由使用者點擊觸發。
 *
 * @since 1.1.4
 */
( function () {
    'use strict';

    var MOBILE_QUERY = '(max-width: 767px), (hover: none) and (pointer: coarse)';
    var FONT_STACK   = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans TC",sans-serif';
    // 按鈕與底部固定列之間最多留 30px；店家設定的距離底部比「列的高度＋間距」高時，照店家的設定，不疊加。
    var BAR_GAP = 30;
    var FLOATING_BOTTOM = 'calc(max(var(--ysch-bottom, 30px), min(var(--ysch-bottom, 30px), ' + BAR_GAP + 'px) + max(var(--ys-ec-buy-bar-height, 0px), var(--ysch-bar-height, 0px), var(--ysch-safe-area, 0px))) + var(--ysch-cart-offset, 0px))';
    var floatingStylesForced = false;
    var refreshFloatingOffset = null;

    function isMobileLike() {
        try {
            return window.matchMedia( MOBILE_QUERY ).matches;
        } catch ( e ) {
            return false;
        }
    }

    function i18n( key, fallback ) {
        try {
            return ( window.ysChatWidgets && window.ysChatWidgets.i18n && window.ysChatWidgets.i18n[ key ] ) || fallback;
        } catch ( e ) {
            return fallback;
        }
    }

    /** 批次設定 inline style。 */
    function css( el, styles ) {
        for ( var k in styles ) {
            el.style[ k ] = styles[ k ];
        }
    }

    /* ── QR 卡片（widget 同側角落彈出） ────── */

    var qrCard = null;

    function closeQrCard() {
        if ( qrCard && qrCard.parentNode ) {
            qrCard.parentNode.removeChild( qrCard );
        }
        qrCard = null;
        document.removeEventListener( 'keydown', onEscClose, true );
        document.removeEventListener( 'click', onOutsideClose, true );
    }

    function onEscClose( e ) {
        if ( 'Escape' === e.key ) {
            closeQrCard();
        }
    }

    function onOutsideClose( e ) {
        if ( qrCard && ! qrCard.contains( e.target ) ) {
            closeQrCard();
        }
    }

    /**
     * 開啟 QR 卡片（錨定在 widget 同側角落）
     *
     * @param {Object} data { url, label, value, color, fg, anchor }
     */
    function openQrCard( data ) {
        if ( 'function' !== typeof window.qrcode ) {
            window.open( data.url, '_blank', 'noopener' );
            return;
        }

        closeQrCard();

        var dataUrl = '';
        try {
            var qr = window.qrcode( 0, 'M' );
            qr.addData( data.url );
            qr.make();
            dataUrl = qr.createDataURL( 6, 12 );
        } catch ( e ) {
            window.open( data.url, '_blank', 'noopener' );
            return;
        }

        // 錨定位置：與 widget 同側（或置中）、疊在 toggle 上方。
        var a        = data.anchor;
        var isCenter = 'center' === a.side;
        var isLeft   = 'left' === a.side;
        var baseTransform = isCenter ? 'translateX(-50%) ' : '';

        qrCard = document.createElement( 'div' );
        qrCard.setAttribute( 'role', 'dialog' );
        qrCard.setAttribute( 'aria-label', data.label );
        css( qrCard, {
            position: 'fixed',
            bottom: ( a.bottom + a.toggleH + 14 ) + 'px',
            width: '272px',
            maxWidth: 'calc(100vw - 32px)',
            background: '#ffffff',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 10px 34px rgba(0,0,0,0.28)',
            zIndex: '99999',
            fontFamily: FONT_STACK,
            opacity: '0',
            transform: baseTransform + 'translateY(8px) scale(0.97)',
            transition: 'opacity 0.16s ease, transform 0.16s ease',
        } );
        if ( isCenter ) {
            qrCard.style.left = a.center_x + 'px';
        } else {
            qrCard.style[ isLeft ? 'left' : 'right' ] = a.side_px + 'px';
        }
        qrCard.setAttribute( 'data-basetransform', baseTransform );

        var header = document.createElement( 'div' );
        css( header, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '11px 14px',
            background: data.color,
            color: data.fg,
        } );

        var title = document.createElement( 'span' );
        title.textContent = data.label;
        css( title, { fontSize: '14px', fontWeight: '700', lineHeight: '1' } );
        header.appendChild( title );

        var closeBtn = document.createElement( 'button' );
        closeBtn.type = 'button';
        closeBtn.setAttribute( 'aria-label', i18n( 'close', 'Close' ) );
        closeBtn.innerHTML = '&#10005;';
        css( closeBtn, {
            border: 'none',
            background: 'transparent',
            color: data.fg,
            fontSize: '15px',
            lineHeight: '1',
            cursor: 'pointer',
            padding: '2px 4px',
            opacity: '0.85',
        } );
        closeBtn.addEventListener( 'click', closeQrCard );
        header.appendChild( closeBtn );
        qrCard.appendChild( header );

        var body = document.createElement( 'div' );
        css( body, {
            padding: '16px 16px 18px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
        } );

        var img = document.createElement( 'img' );
        img.alt = 'QR Code — ' + data.label;
        img.src = dataUrl;
        css( img, {
            width: '184px',
            height: '184px',
            imageRendering: 'pixelated',
            border: '1px solid #edf1f4',
            borderRadius: '8px',
            display: 'block',
        } );
        body.appendChild( img );

        var hint = document.createElement( 'p' );
        hint.textContent = i18n( 'scanQr', 'Scan with your phone' );
        css( hint, { margin: '0', fontSize: '13px', color: '#2c3e50', fontWeight: '600' } );
        body.appendChild( hint );

        if ( data.value ) {
            var val = document.createElement( 'p' );
            val.textContent = data.value;
            css( val, {
                margin: '0',
                fontSize: '12px',
                color: '#7b8a96',
                wordBreak: 'break-all',
                textAlign: 'center',
                maxWidth: '100%',
            } );
            body.appendChild( val );
        }

        var open = document.createElement( 'a' );
        open.href = data.url;
        if ( /^https?:\/\//i.test( data.url ) ) {
            open.target = '_blank';
            open.rel = 'noopener nofollow';
        }
        open.textContent = i18n( 'openLink', 'Open directly' );
        css( open, {
            display: 'inline-block',
            marginTop: '2px',
            padding: '8px 20px',
            borderRadius: '18px',
            fontSize: '13px',
            fontWeight: '600',
            textDecoration: 'none',
            background: data.color,
            color: data.fg,
        } );
        body.appendChild( open );

        qrCard.appendChild( body );
        document.body.appendChild( qrCard );

        // 入場動畫（置中時保留 translateX(-50%)）。
        requestAnimationFrame( function () {
            if ( qrCard ) {
                qrCard.style.opacity = '1';
                qrCard.style.transform = baseTransform + 'translateY(0) scale(1)';
            }
        } );

        // 點卡片外關閉（capture 延後掛避免吃到當下這次點擊）。
        setTimeout( function () {
            document.addEventListener( 'keydown', onEscClose, true );
            document.addEventListener( 'click', onOutsideClose, true );
        }, 0 );

        closeBtn.focus();
    }

    /** 由瀏覽器解析底距公式；測量節點沒有可見內容，讀完立即移除。 */
    function floatingBaseBottom( wrap ) {
        var probe = document.createElement( 'span' );
        var cs = getComputedStyle( wrap );
        probe.setAttribute( 'aria-hidden', 'true' );
        probe.style.cssText = 'position:fixed!important;display:block!important;left:0!important;width:0!important;height:0!important;margin:0!important;padding:0!important;border:0!important;visibility:hidden!important;pointer-events:none!important;transition:none!important;animation:none!important;';
        probe.style.setProperty( 'bottom', FLOATING_BOTTOM, 'important' );
        var properties = [ '--ysch-bottom', '--ys-ec-buy-bar-height', '--ysch-bar-height', '--ysch-safe-area' ];
        for ( var i = 0; i < properties.length; i++ ) {
            var value = cs.getPropertyValue( properties[ i ] );
            if ( value ) { probe.style.setProperty( properties[ i ], value ); }
        }
        probe.style.setProperty( '--ysch-cart-offset', '0px' );
        document.body.appendChild( probe );
        var bottom = parseFloat( getComputedStyle( probe ).bottom );
        document.body.removeChild( probe );
        return bottom;
    }

    /** 讀取按鈕目前的位置，供 QR 卡片與浮動避讓共用。 */
    function widgetAnchor( wrap, toggle ) {
        var cs = getComputedStyle( wrap );
        var rect = wrap.getBoundingClientRect();
        var isLeft = wrap.classList.contains( 'ysch-pos-left' );
        var isCenter = wrap.classList.contains( 'ysch-pos-center' );
        return {
            side: isCenter ? 'center' : ( isLeft ? 'left' : 'right' ),
            side_px: parseInt( isLeft ? cs.left : cs.right, 10 ) || 20,
            center_x: rect.left + rect.width / 2,
            bottom: parseInt( cs.bottom, 10 ) || 30,
            toggleH: toggle.offsetHeight || 56,
        };
    }

    /** 元件的版面矩形：扣掉滑鼠移入的放大效果，位置才不會跟著跳。 */
    function layoutRect( el ) {
        var rect = el.getBoundingClientRect();
        var left = rect.left + ( rect.width - el.offsetWidth ) / 2;
        var top = rect.top + ( rect.height - el.offsetHeight ) / 2;
        return { left: left, right: left + el.offsetWidth, top: top, bottom: top + el.offsetHeight };
    }

    /** 沿核心公開高度、按鈕類別與畫面底部的固定列避讓，不改店家的原始距離設定。 */
    function setupFloatingOffset( wrap, toggle ) {
        // 瀏覽器不認得 max() 時底距公式會失效，維持原本的固定底距。
        if ( ! window.CSS || ! CSS.supports || ! CSS.supports( 'bottom', 'max(0px, 1px)' ) ) { return; }
        var list = wrap.querySelector( '.ysch-items' );
        var lastBuyBar = '';
        var pending = false;
        var integrated = false;
        var positionForced = false;
        var forcedBottom = '';
        var originalBottom = wrap.style.getPropertyValue( 'bottom' );
        var originalPriority = wrap.style.getPropertyPriority( 'bottom' );
        var observed = [];
        var sizeObserver = 'function' === typeof ResizeObserver ? new ResizeObserver( schedule ) : null;
        // 只有安裝 YS CART 的網站會量畫面底部的固定列；其他網站完全不量。
        var watchBars = '1' === wrap.getAttribute( 'data-yscart' ) && 'function' === typeof document.elementsFromPoint;
        var bars = [];
        var watchedBars = [];
        var barObserver = watchBars && sizeObserver ? new ResizeObserver( function () { checkBars( true ); } ) : null;
        var barHeight = 0;
        var barMeasured = 0;
        var barChanges = [];
        var holdTimer = 0;
        var holdRest = 0;
        var releasedAt = 0;
        var barTimer = 0;
        var barUrgent = false;
        var lastScroll = 0;
        var pageObserver = null;

        /**
         * 這個元素如果是貼著底線的固定列，回傳它的上緣；不是就回傳底線。
         * 全螢幕遮罩、超過半個畫面的面板、窄的浮動工具、收在畫面外或看不見的都不算；
         * 有些佈景會把整塊頁尾固定在底部，捲到底才露出來，所以頁尾要夠矮才算。
         */
        function barTop( el, box, floor, reach ) {
            var cs = getComputedStyle( el );
            var rect = el.getBoundingClientRect();
            var pinned = 'fixed' === cs.position || ( cs.position.indexOf( 'sticky' ) >= 0 && 'auto' !== cs.bottom );
            var height = Math.min( rect.bottom, floor ) - rect.top;
            var most = el.matches( 'footer, [role="contentinfo"], #footer, .site-footer' ) ? 120 : window.innerHeight / 2;
            if ( ! pinned || 'visible' !== cs.visibility || height < 1 || height > most || rect.bottom <= floor - reach
                || rect.width < document.documentElement.clientWidth / 2 || rect.left >= box.right || rect.right <= box.left ) { return floor; }
            for ( var node = el; node; node = node.parentElement ) {
                if ( 0 === parseFloat( getComputedStyle( node ).opacity ) ) { return floor; }
            }
            return rect.top;
        }

        /** 盯著固定列的大小；每一列只登記一次，離開頁面才取消。 */
        function watchBar( el ) {
            if ( ! barObserver || watchedBars.indexOf( el ) >= 0 ) { return; }
            watchedBars.push( el );
            barObserver.observe( el );
        }

        /** 在底線上方、聊天按鈕會停的那一塊找固定列；墊在頁面內容後面的不算。 */
        function findBars( box, floor, rest ) {
            var front = [];
            var behind = [];
            var size = toggle.offsetHeight;
            var right = document.documentElement.clientWidth - 2;
            var xs = [ box.left + 4, ( box.left + box.right ) / 2, box.right - 4 ];
            var ys = [ 2, 20, rest + 1, rest + size / 2, rest + size - 1 ];
            for ( var i = 0; i < xs.length * ys.length; i++ ) {
                var stack = document.elementsFromPoint( Math.max( 1, Math.min( right, xs[ i % xs.length ] ) ), floor - ys[ Math.floor( i / xs.length ) ] );
                var covered = false;
                for ( var j = 0; j < stack.length; j++ ) {
                    if ( wrap.contains( stack[ j ] ) || ( qrCard && qrCard.contains( stack[ j ] ) ) || stack[ j ].closest( '.ys-ec-mini-cart' ) ) { continue; }
                    if ( covered ) {
                        for ( var k = 0; k < bars.length; k++ ) {
                            if ( bars[ k ].contains( stack[ j ] ) ) { behind.push( bars[ k ] ); }
                        }
                        continue;
                    }
                    var floating = false;
                    for ( var el = stack[ j ]; el && el !== document.body && el !== document.documentElement; el = el.parentElement ) {
                        var position = getComputedStyle( el ).position;
                        if ( 'fixed' === position ) { floating = true; }
                        if ( ( 'fixed' === position || position.indexOf( 'sticky' ) >= 0 ) && barTop( el, box, floor, rest + size ) < floor ) {
                            front.push( el );
                            if ( bars.indexOf( el ) < 0 ) {
                                bars.push( el );
                                watchBar( el );
                            }
                        }
                    }
                    // 一般頁面內容以下的都被蓋住了。
                    covered = ! floating;
                }
            }
            bars = bars.filter( function ( bar ) { return behind.indexOf( bar ) < 0 || front.indexOf( bar ) >= 0; } );
        }

        /** 畫面底部的固定列總共多高，上下疊好幾條時算到最上面那條；沒有就是 0。 */
        function stackHeight() {
            var cs = getComputedStyle( wrap );
            var box = wrap.getBoundingClientRect();
            if ( 'fixed' !== cs.position || ! box.width ) { return 0; }
            bars = bars.filter( function ( bar ) { return document.documentElement.contains( bar ); } );
            watchedBars = watchedBars.filter( function ( bar ) {
                if ( document.documentElement.contains( bar ) ) { return true; }
                barObserver.unobserve( bar );
                return false;
            } );
            var floor = box.bottom + parseFloat( cs.bottom );
            var level = floor;
            var size = toggle.offsetHeight;
            var rest = parseFloat( wrap.style.getPropertyValue( '--ysch-bottom' ) );
            if ( ! isFinite( rest ) ) { rest = BAR_GAP; }
            for ( var round = 0; round < 4; round++ ) {
                findBars( box, level, rest );
                var top = level;
                for ( var i = 0; i < bars.length; i++ ) { top = Math.min( top, barTop( bars[ i ], box, level, rest + size ) ); }
                // 找不到更高的列，或再往上就放不下按鈕，就停在這裡。
                if ( top >= level || top < size + BAR_GAP ) { break; }
                level = top;
                rest = Math.min( rest, BAR_GAP );
            }
            return floor - level;
        }

        /**
         * 固定列自己一直來回變高變矮時，停在最高的位置休息一下再看，連續 7 次一樣高才放開。
         * 還在晃、或剛放開又晃，就休息久一點，從 2 秒到最多 10 秒。
         */
        function holdBars() {
            var last = 0;
            var same = 0;
            holdRest = holdRest ? Math.min( holdRest * 2, 10000 ) : 2000;
            holdTimer = setTimeout( function look() {
                var measured = stackHeight();
                if ( same && Math.abs( measured - last ) >= 1 ) { holdBars(); return; }
                last = measured;
                same++;
                // 每次間隔不同，才不會剛好和它同步而誤以為停了。
                if ( same < 7 ) { holdTimer = setTimeout( look, 60 + 20 * same ); return; }
                releaseBars();
            }, holdRest );
        }

        /** 不再停住，馬上重新量。 */
        function releaseBars() {
            clearTimeout( holdTimer );
            holdTimer = 0;
            releasedAt = performance.now();
            barChanges = [];
            schedule();
        }

        /**
         * 更新固定列的高度，回傳有沒有變。
         * 版面位置帶小數，按鈕移動後再量會差一點點，所以取整數，和上次差不到 1px 就當沒變。
         * 停住的時候只會往上讓，不會往下。
         */
        function measureBars() {
            if ( ! watchBars ) { return false; }
            var measured = stackHeight();
            if ( Math.abs( measured - barMeasured ) < 1 || ( holdTimer && measured < barMeasured ) ) { return false; }
            var now = performance.now();
            var up = measured > barMeasured;
            barMeasured = measured;
            // 扣掉量測誤差再取整數，整數高的列才不會多 1px。
            barHeight = Math.ceil( measured - 0.1 );
            if ( holdTimer ) { return true; }
            barChanges = barChanges.filter( function ( change ) { return now - change.at < 2000; } );
            barChanges.push( { at: now, up: up, height: barHeight } );
            var turns = 0;
            for ( var i = 1; i < barChanges.length; i++ ) {
                if ( barChanges[ i ].up !== barChanges[ i - 1 ].up ) { turns++; }
            }
            if ( turns >= 4 ) {
                barHeight = Math.max.apply( null, barChanges.map( function ( change ) { return change.height; } ) );
                barMeasured = barHeight;
                if ( now - releasedAt > 3000 ) { holdRest = 0; }
                holdBars();
            }
            return true;
        }

        /** 稍後量一次固定列，高度有變才重新擺放。捲動中不量，停下來才量；urgent 是畫面上的元件有增減或剛跑完動畫。 */
        function checkBars( urgent ) {
            barUrgent = barUrgent || urgent;
            if ( barTimer ) { return; }
            barTimer = setTimeout( function () {
                barTimer = 0;
                if ( ! barUrgent && performance.now() - lastScroll < 150 ) { checkBars( false ); return; }
                barUrgent = false;
                if ( measureBars() ) {
                    schedule();
                    // 列可能還在滑動，隔一下再量，直到停住。
                    checkBars( true );
                }
            }, 100 );
        }

        function writeOffset( name, value ) {
            if ( wrap.style.getPropertyValue( name ) !== value ) {
                wrap.style.setProperty( name, value );
            }
        }

        function placeBottom( priority ) {
            if ( ! forcedBottom || wrap.style.getPropertyValue( 'bottom' ) !== forcedBottom || priority !== wrap.style.getPropertyPriority( 'bottom' ) ) {
                wrap.style.setProperty( 'bottom', FLOATING_BOTTOM, priority );
                forcedBottom = wrap.style.getPropertyValue( 'bottom' );
            }
        }

        /** 購物車面板展開且左右重疊時先收起聊天按鈕，關閉面板後再顯示；店家藏起浮動購物車、用自己的按鈕開面板時也一樣。 */
        function hideBehindPanel() {
            var panel = document.querySelector( '.ys-ec-mini-cart-panel.ys-ec-mini-cart-open' );
            var covered = false;
            if ( panel ) {
                var button = layoutRect( toggle );
                var rect = panel.getBoundingClientRect();
                covered = button.left < rect.right && button.right > rect.left;
            }
            writeOffset( 'visibility', covered ? 'hidden' : '' );
            // 展開中的選單在樣式表裡指定了可見，要跟著一起收。
            list.style.visibility = covered ? 'hidden' : '';
        }

        function update() {
            pending = false;
            var carts = document.querySelectorAll( '.ys-ec-mini-cart .ys-ec-mini-cart-toggle' );
            var visible = [];
            for ( var i = 0; i < carts.length; i++ ) {
                var cartStyle = getComputedStyle( carts[ i ] );
                var cartRect = carts[ i ].getBoundingClientRect();
                if ( cartRect.width > 0 && cartRect.height > 0 && 'hidden' !== cartStyle.visibility && 'collapse' !== cartStyle.visibility && ! carts[ i ].closest( '[hidden], [inert], [aria-hidden="true"]' ) ) {
                    visible.push( layoutRect( carts[ i ] ) );
                }
                if ( sizeObserver && observed.indexOf( carts[ i ] ) < 0 ) {
                    sizeObserver.observe( carts[ i ] );
                    observed.push( carts[ i ] );
                }
            }
            if ( sizeObserver ) {
                observed = observed.filter( function ( el ) {
                    if ( document.documentElement.contains( el ) ) { return true; }
                    sizeObserver.unobserve( el );
                    return false;
                } );
            }

            var buyBar = getComputedStyle( document.body ).getPropertyValue( '--ys-ec-buy-bar-height' ).trim();
            measureBars();
            // 核心發布的是 px 高度；零高度與解除固定一樣還原原定位。
            var hasCore = parseFloat( buyBar ) > 0 || barHeight > 0 || visible.length > 0;
            lastBuyBar = document.body.style.getPropertyValue( '--ys-ec-buy-bar-height' );
            // 沒有核心元件（含沒有安裝 YS CART）的頁面不改任何樣式，只在購物車面板展開時收起。
            if ( ! hasCore && ! integrated ) { hideBehindPanel(); return; }
            var styleMode = wrap.getAttribute( 'data-stylemode' ) || 'auto';
            // 購買列高度已含安全區；底距公式取兩者較大值，避免重複墊高。
            writeOffset( '--ysch-safe-area', hasCore ? 'env(safe-area-inset-bottom, 0px)' : '0px' );
            if ( watchBars ) { writeOffset( '--ysch-bar-height', barHeight + 'px' ); }
            var previous = parseFloat( wrap.style.getPropertyValue( '--ysch-cart-offset' ) ) || 0;
            var baseBottom = hasCore ? floatingBaseBottom( wrap ) : 0;
            if ( hasCore && ! positionForced ) { placeBottom( originalPriority ); }
            var actualBottom = parseFloat( getComputedStyle( wrap ).bottom );
            var positionOverridden = hasCore && ( ! isFinite( actualBottom ) || ! isFinite( baseBottom ) || Math.abs( actualBottom - baseBottom - previous ) > 0.5 );
            // 只修復核心元件需要的定位；關閉相容模式時尊重佈景的定位覆寫。
            if ( hasCore && ( 'force' === styleMode || floatingStylesForced || ( 'auto' === styleMode && ( positionForced || positionOverridden ) ) ) ) {
                placeBottom( 'important' );
                positionForced = true;
            } else if ( ! hasCore ) {
                if ( wrap.style.getPropertyValue( 'bottom' ) === forcedBottom ) {
                    wrap.style.setProperty( 'bottom', originalBottom, originalPriority );
                }
                positionForced = false;
            }
            actualBottom = parseFloat( getComputedStyle( wrap ).bottom );
            var appliedOffset = isFinite( actualBottom ) && isFinite( baseBottom ) ? actualBottom - baseBottom : 0;
            var mayOffset = hasCore && isFinite( baseBottom ) && ( 'off' !== styleMode || ! positionOverridden );
            var pieces = [ layoutRect( toggle ) ];
            if ( wrap.classList.contains( 'ysch-open' ) ) { pieces.push( layoutRect( list ) ); }
            var cs = getComputedStyle( wrap );
            var gap = parseFloat( cs.rowGap ) || parseFloat( cs.gap ) || 0;
            var offset = 0;
            for ( var j = 0; mayOffset && j < visible.length; j++ ) {
                var cart = visible[ j ];
                for ( var p = 0; p < pieces.length; p++ ) {
                    var piece = pieces[ p ];
                    var unshiftedTop = piece.top + appliedOffset;
                    var unshiftedBottom = piece.bottom + appliedOffset;
                    if ( piece.left < cart.right && piece.right > cart.left
                        && unshiftedTop < cart.bottom + gap && unshiftedBottom > cart.top - gap ) {
                        offset = Math.max( offset, unshiftedBottom - cart.top + gap );
                    }
                }
            }
            // 位置帶小數，扣掉量測誤差再取整數，才不會每次差 1px。
            offset = Math.max( 0, Math.ceil( offset - 0.1 ) );
            writeOffset( '--ysch-cart-offset', offset + 'px' );

            hideBehindPanel();
            // 抬高後放不下全部聯絡項目時，選單改成可以捲動。
            var room = window.innerHeight - ( mayOffset ? baseBottom + offset : actualBottom ) - toggle.offsetHeight - gap - 8;
            var tooTall = hasCore && list.scrollHeight > room;
            list.style.maxHeight = tooTall ? Math.max( 60, Math.floor( room ) ) + 'px' : '';
            list.style.overflow = tooTall ? 'hidden auto' : '';

            if ( qrCard && ( hasCore || integrated ) ) {
                var anchor = widgetAnchor( wrap, toggle );
                qrCard.style.bottom = ( anchor.bottom + anchor.toggleH + 14 ) + 'px';
                if ( 'center' === anchor.side ) {
                    qrCard.style.left = anchor.center_x + 'px';
                    qrCard.style.removeProperty( 'right' );
                } else {
                    qrCard.style[ 'left' === anchor.side ? 'left' : 'right' ] = anchor.side_px + 'px';
                }
            }
            integrated = hasCore;
            // 剛才的異動都是自己寫的，不必再觸發一次重算。
            if ( pageObserver ) { pageObserver.takeRecords(); }
        }

        function schedule() {
            if ( pending ) { return; }
            pending = true;
            requestAnimationFrame( update );
        }

        function isCartNode( node ) {
            return node && 1 === node.nodeType && ( node.matches( '.ys-ec-mini-cart' ) || node.closest( '.ys-ec-mini-cart' ) );
        }

        if ( sizeObserver ) { sizeObserver.observe( toggle ); sizeObserver.observe( wrap ); }
        if ( 'function' === typeof MutationObserver ) {
            pageObserver = new MutationObserver( function ( mutations ) {
                for ( var i = 0; i < mutations.length; i++ ) {
                    var change = mutations[ i ];
                    // 重複設成同一個值（例如每次捲動都再加一次同樣的類別）不算有變。
                    if ( watchBars && 'attributes' === change.type && change.oldValue === change.target.getAttribute( change.attributeName ) ) { continue; }
                    // 佈景捲動時常改 html／body 的行內樣式；購買列高度沒變就不重算。
                    if ( 'style' === change.attributeName && ( change.target === document.body || change.target === document.documentElement )
                        && lastBuyBar === document.body.style.getPropertyValue( '--ys-ec-buy-bar-height' ) ) { continue; }
                    if ( ( 'attributes' === change.type && ( change.target === document.body || change.target === document.documentElement || change.target === wrap || change.target.querySelector( '.ys-ec-mini-cart' ) ) ) || isCartNode( change.target ) ) {
                        schedule();
                        return;
                    }
                    var nodes = Array.prototype.slice.call( change.addedNodes ).concat( Array.prototype.slice.call( change.removedNodes ) );
                    for ( var j = 0; j < nodes.length; j++ ) {
                        if ( isCartNode( nodes[ j ] ) || ( 1 === nodes[ j ].nodeType && nodes[ j ].querySelector( '.ys-ec-mini-cart' ) ) ) { schedule(); return; }
                        if ( watchBars && 1 === nodes[ j ].nodeType ) { checkBars( true ); }
                    }
                    // 固定列用類別、屬性或行內樣式出現或收掉。
                    if ( watchBars && 'attributes' === change.type && ! wrap.contains( change.target ) ) { checkBars( 'style' !== change.attributeName ); }
                }
            } );
            pageObserver.observe( document.documentElement, { attributes: true, attributeOldValue: watchBars, attributeFilter: [ 'class', 'style', 'hidden', 'inert', 'aria-hidden' ].concat( watchBars ? [ 'open' ] : [] ), childList: true, subtree: true } );
        }
        refreshFloatingOffset = schedule;
        wrap.addEventListener( 'transitionend', function ( event ) {
            if ( 'transform' === event.propertyName && event.target.classList.contains( 'ysch-item-row' ) ) { schedule(); }
        } );
        // 購物車用動畫滑入或改變寬度時，剛開始量到的還不是最後位置，停下來後再量一次。
        [ 'animationend', 'transitionend' ].forEach( function ( type ) {
            document.addEventListener( type, function ( event ) {
                if ( event.target.matches && event.target.matches( '.ys-ec-mini-cart, .ys-ec-mini-cart-toggle, .ys-ec-mini-cart-panel' ) ) { schedule(); }
                if ( watchBars && ! wrap.contains( event.target ) ) { checkBars( true ); }
            } );
        } );
        if ( watchBars ) {
            window.addEventListener( 'scroll', function () {
                lastScroll = performance.now();
                checkBars( false );
            }, { passive: true } );
        }
        // 轉向或改變視窗大小時一定重新量，不再停住。
        window.addEventListener( 'resize', function () {
            holdRest = 0;
            releaseBars();
        } );
        window.addEventListener( 'load', schedule );
        if ( window.visualViewport ) { window.visualViewport.addEventListener( 'resize', schedule ); }
        update();
    }

    /* ── 初始化 ───────────────────────────── */

    function init() {
        var wrap = document.getElementById( 'ys-chat-widgets' );
        if ( ! wrap ) {
            return;
        }
        var toggle = wrap.querySelector( '.ysch-toggle' );
        if ( ! toggle ) {
            return;
        }

        var iconOpen  = toggle.querySelector( '.ysch-toggle-open' );
        var iconClose = toggle.querySelector( '.ysch-toggle-close' );

        function setOpen( open ) {
            wrap.classList.toggle( 'ysch-open', open );
            toggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
            // 開/關 icon 交換由 JS 直接控制 inline opacity（inline 樣式已蓋過 CSS，
            // 故不能依賴 CSS 的 .ysch-open 規則做交換）。
            if ( iconOpen ) { iconOpen.style.opacity = open ? '0' : '1'; }
            if ( iconClose ) { iconClose.style.opacity = open ? '1' : '0'; }
        }

        toggle.addEventListener( 'click', function () {
            setOpen( ! wrap.classList.contains( 'ysch-open' ) );
        } );

        document.addEventListener( 'click', function ( e ) {
            if ( wrap.classList.contains( 'ysch-open' ) && ! wrap.contains( e.target ) && ! ( qrCard && qrCard.contains( e.target ) ) ) {
                setOpen( false );
            }
        } );

        document.addEventListener( 'keydown', function ( e ) {
            if ( 'Escape' === e.key && wrap.classList.contains( 'ysch-open' ) && ! qrCard ) {
                setOpen( false );
                toggle.focus();
            }
        } );

        // popup（QR）模式：桌機攔截 App 點擊 → 同側角落彈 QR 卡片；手機放行直接開。
        if ( 'popup' === wrap.getAttribute( 'data-mode' ) ) {
            wrap.addEventListener( 'click', function ( e ) {
                var item = e.target && e.target.closest ? e.target.closest( '.ysch-item' ) : null;
                if ( ! item || isMobileLike() ) {
                    return;
                }
                e.preventDefault();

                openQrCard( {
                    url:   item.getAttribute( 'href' ),
                    label: item.getAttribute( 'data-applabel' ) || '',
                    value: item.getAttribute( 'data-appvalue' ) || '',
                    color: item.getAttribute( 'data-appcolor' ) || '#8fa8b8',
                    fg:    item.getAttribute( 'data-appfg' ) || '#ffffff',
                    anchor: widgetAnchor( wrap, toggle ),
                } );
            } );
        }

        // ── 相容模式：auto = 偵測被主題破壞才強制（自動防呆） ──
        var styleMode = wrap.getAttribute( 'data-stylemode' ) || 'auto';
        if ( 'auto' === styleMode ) {
            setupAutoHeal( wrap, toggle );
        }
        setupFloatingOffset( wrap, toggle );
    }

    /** 以 !important 逐條套用（JS 端最高優先級，連 stylesheet !important 都壓得過）。 */
    function setImportant( el, map ) {
        if ( ! el ) { return; }
        for ( var k in map ) {
            try { el.style.setProperty( k, map[ k ], 'important' ); } catch ( e ) {}
        }
    }

    /** 判斷主按鈕是否被主題破壞（底色被清成透明，或尺寸明顯小於設定值）。 */
    function toggleLooksBroken( toggle, outer ) {
        var cs = getComputedStyle( toggle );
        var bg = cs.backgroundColor;
        var transparent = ( 'rgba(0, 0, 0, 0)' === bg || 'transparent' === bg );
        var w = parseFloat( cs.width ) || 0;
        return transparent || w < ( outer - 12 );
    }

    /** 強制套用關鍵樣式（用 widget 上的 data 色值與尺寸 — 尊重使用者設定）。 */
    function forceStyles( wrap, toggle ) {
        var color = wrap.getAttribute( 'data-color' ) || '#8fa8b8';
        var fg    = wrap.getAttribute( 'data-fg' ) || '#ffffff';
        var outer = ( parseInt( wrap.getAttribute( 'data-outer' ), 10 ) || 56 ) + 'px';
        var inner = ( parseInt( wrap.getAttribute( 'data-inner' ), 10 ) || 46 ) + 'px';
        floatingStylesForced = true;
        if ( refreshFloatingOffset ) { refreshFloatingOffset(); }
        setImportant( toggle, {
            'position': 'relative', 'box-sizing': 'border-box', 'display': 'flex',
            'align-items': 'center', 'justify-content': 'center',
            'width': outer, 'height': outer, 'min-width': outer,
            'padding': '0', 'margin': '0', 'border': 'none', 'border-radius': '50%',
            'background': color, 'color': fg, 'cursor': 'pointer', 'line-height': '0',
            'box-shadow': '0 4px 14px rgba(0,0,0,0.22)'
        } );
        var spans = toggle.querySelectorAll( '.ysch-toggle-open, .ysch-toggle-close' );
        for ( var i = 0; i < spans.length; i++ ) {
            setImportant( spans[ i ], { 'position': 'absolute', 'inset': '0', 'display': 'flex', 'align-items': 'center', 'justify-content': 'center', 'margin': '0' } );
        }
        var items = wrap.querySelectorAll( '.ysch-item' );
        for ( var j = 0; j < items.length; j++ ) {
            var icon = items[ j ].querySelector( '.ysch-icon' );
            setImportant( icon, {
                'box-sizing': 'border-box', 'display': 'flex', 'align-items': 'center', 'justify-content': 'center',
                'width': inner, 'height': inner, 'min-width': inner, 'border-radius': '50%',
                'background': items[ j ].getAttribute( 'data-appcolor' ) || color,
                'color': items[ j ].getAttribute( 'data-appfg' ) || '#ffffff', 'flex': '0 0 auto', 'line-height': '0'
            } );
        }
    }

    /** 自動防呆：載入後多個時點檢查，一旦偵測破壞即強制修正。 */
    function setupAutoHeal( wrap, toggle ) {
        var healed = false;
        var outer = parseInt( wrap.getAttribute( 'data-outer' ), 10 ) || 56;
        function heal() {
            if ( healed ) { return; }
            if ( toggleLooksBroken( toggle, outer ) ) {
                forceStyles( wrap, toggle );
                healed = true;
            }
        }
        heal();
        // 主題 CSS 可能較晚套用 → 多檢查幾次。
        window.addEventListener( 'load', heal );
        setTimeout( heal, 300 );
        setTimeout( heal, 1000 );
        setTimeout( heal, 2500 );
    }

    if ( 'loading' === document.readyState ) {
        document.addEventListener( 'DOMContentLoaded', init );
    } else {
        init();
    }
} )();
