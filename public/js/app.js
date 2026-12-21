// IsraelStay - live date-synced search, affiliate deep links (marker 720382, trs 520067), GA4 events
var TRAVELPAYOUTS_MARKER = "720382";
var TRAVELPAYOUTS_TRS = "520067";

function trackEvent(name, params) {
    if (typeof gtag === 'function') {
        gtag('event', name, params || {});
    }
}

function buildHotellookUrl(opts) {
    var params = new URLSearchParams();
    params.set('destination', (opts && opts.destination) || 'Tel Aviv');
    if (opts && opts.checkin) params.set('checkin', opts.checkin);
    if (opts && opts.checkout) params.set('checkout', opts.checkout);
    params.set('adults', (opts && opts.adults) || '2');
    var marker = TRAVELPAYOUTS_MARKER + (opts && opts.subId ? '.' + opts.subId : '');
    params.set('marker', marker);
    params.set('trs', TRAVELPAYOUTS_TRS);
    return 'https://search.hotellook.com/hotels?' + params.toString();
}

function initDates() {
    var checkin = document.getElementById('search-checkin');
    var checkout = document.getElementById('search-checkout');
    if (checkin && checkout) {
        var tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        checkin.value = tomorrow.toISOString().split('T')[0];
        var plus4 = new Date();
        plus4.setDate(plus4.getDate() + 4);
        checkout.value = plus4.toISOString().split('T')[0];
    }
}

var IS_HE = (document.documentElement.lang || '').indexOf('he') === 0;

function executeSearch() {
    var btn = document.getElementById('btnSearch');
    var destEl = document.getElementById('search-dest');
    var cinEl = document.getElementById('search-checkin');
    var coutEl = document.getElementById('search-checkout');
    var adultsEl = document.getElementById('search-adults');
    if (!destEl || !cinEl || !coutEl) return;

    var dest = destEl.value;
    var checkin = cinEl.value;
    var checkout = coutEl.value;
    var adults = adultsEl ? adultsEl.value : '2';

    if (!checkin || !checkout) {
        alert(IS_HE ? "נא לבחור תאריכי צ'ק-אין וצ'ק-אאוט." : "Please select check-in and check-out dates.");
        return;
    }

    trackEvent('search_submit', { destination: dest, placement: 'home_hero' });
    var url = buildHotellookUrl({
        destination: dest,
        checkin: checkin,
        checkout: checkout,
        adults: adults,
        subId: 'home_hero'
    });

    if (btn) {
        var originalText = btn.innerHTML;
        btn.innerHTML = (IS_HE ? 'מעביר להשוואת מחירים...' : 'Opening live price comparison...');
        btn.disabled = true;
        setTimeout(function () {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }, 700);
    }

    window.open(url, '_blank', 'noopener');
    trackEvent('affiliate_click', { destination: dest, placement: 'home_hero', sub_id: 'home_hero' });
}

// Curated hotel cards -> ALWAYS read live check-in/check-out/adults at click time (fixes stale date bug!)
function initHotelCards() {
    var cards = document.querySelectorAll('.hotel-card');
    cards.forEach(function (card, idx) {
        var hotel = card.getAttribute('data-hotel');
        if (!hotel) return;
        var dest = card.getAttribute('data-dest') || 'Israel';
        var subId = 'home_featured_' + (idx + 1);
        card.style.cursor = 'pointer';
        card.addEventListener('click', function (ev) {
            if (ev.target.closest('button, a')) return;
            var checkinElem = document.getElementById('search-checkin') || document.getElementById('inDate');
            var checkoutElem = document.getElementById('search-checkout') || document.getElementById('outDate');
            var adultsElem = document.getElementById('search-adults');
            var url = buildHotellookUrl({
                destination: hotel,
                checkin: checkinElem ? checkinElem.value : '',
                checkout: checkoutElem ? checkoutElem.value : '',
                adults: adultsElem ? adultsElem.value : '2',
                subId: subId
            });
            trackEvent('affiliate_click', { destination: dest, hotel: hotel, placement: 'home_featured', sub_id: subId });
            window.open(url, '_blank', 'noopener');
        });
    });
}

function initFooterDests() {
    document.querySelectorAll('.footer-dest').forEach(function (a) {
        var dest = a.getAttribute('data-dest');
        if (!dest) return;
        var subId = 'footer_' + dest.toLowerCase().replace(/\s+/g, '_');
        a.href = buildHotellookUrl({ destination: dest, subId: subId });
        a.target = '_blank';
        a.rel = 'nofollow sponsored noopener';
        a.addEventListener('click', function () {
            trackEvent('affiliate_click', { destination: dest, placement: 'footer', sub_id: subId });
        });
    });
}

window.addEventListener('scroll', function () {
    var nav = document.querySelector('.navbar, .site-header');
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 14);
}, { passive: true });

document.addEventListener('DOMContentLoaded', function () {
    initDates();
    initHotelCards();
    initFooterDests();
});
