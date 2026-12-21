// IsraelStay - search, affiliate deep links with sub-IDs, GA4 events
var TRAVELPAYOUTS_MARKER = "720382";
var TRAVELPAYOUTS_TRS = "520067";

function trackEvent(name, params) {
    if (typeof gtag === 'function') {
        gtag('event', name, params || {});
    }
}

function buildHotellookUrl(opts) {
    var params = new URLSearchParams();
    params.set('destination', opts.destination);
    if (opts.checkin) params.set('checkin', opts.checkin);
    if (opts.checkout) params.set('checkout', opts.checkout);
    params.set('adults', opts.adults || '2');
    var marker = TRAVELPAYOUTS_MARKER + (opts.subId ? '.' + opts.subId : '');
    params.set('marker', marker);
    params.set('trs', TRAVELPAYOUTS_TRS);
    return 'https://search.hotellook.com/hotels?' + params.toString();
}

// Set default dates (check-in tomorrow, check-out in 4 days)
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
    var dest = document.getElementById('search-dest').value;
    var checkin = document.getElementById('search-checkin').value;
    var checkout = document.getElementById('search-checkout').value;
    var adults = document.getElementById('search-adults').value;

    if (!checkin || !checkout) {
        alert(IS_HE ? "נא לבחור תאריכי צ'ק-אין וצ'ק-אאוט." : "Please select check-in and check-out dates.");
        return;
    }

    trackEvent('search_submit', { destination: dest, placement: 'home_hero' });

    var originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + (IS_HE ? 'מעביר להשוואת מחירים...' : 'Opening live price comparison...');
    btn.style.opacity = '0.8';
    btn.disabled = true;

    var url = buildHotellookUrl({
        destination: dest,
        checkin: checkin,
        checkout: checkout,
        adults: adults,
        subId: 'home_hero'
    });

    setTimeout(function () {
        window.open(url, '_blank');
        trackEvent('affiliate_click', { destination: dest, placement: 'home_hero', sub_id: 'home_hero' });
        btn.innerHTML = originalText;
        btn.style.opacity = '1';
        btn.disabled = false;
    }, 600);
}

// Curated hotel cards -> per-hotel deep link with per-card sub-ID
function initHotelCards() {
    var cards = document.querySelectorAll('.hotel-card');
    cards.forEach(function (card, idx) {
        var hotel = card.getAttribute('data-hotel');
        var dest = card.getAttribute('data-dest') || 'Israel';
        var subId = 'home_featured_' + (idx + 1);
        var checkinElem = document.getElementById('search-checkin');
        var checkoutElem = document.getElementById('search-checkout');
        var url = buildHotellookUrl({
            destination: hotel,
            checkin: checkinElem ? checkinElem.value : '',
            checkout: checkoutElem ? checkoutElem.value : '',
            subId: subId
        });
        card.style.cursor = 'pointer';
        card.addEventListener('click', function () {
            trackEvent('affiliate_click', { destination: dest, hotel: hotel, placement: 'home_featured', sub_id: subId });
            window.open(url, '_blank');
        });
    });
}

// Footer destination links -> deep links with sub-IDs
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

// Navbar scroll effect
window.addEventListener('scroll', function () {
    var nav = document.querySelector('.navbar');
    if (!nav) return;
    if (window.scrollY > 50) {
        nav.style.background = 'rgba(11, 25, 44, 0.98)';
        nav.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
    } else {
        nav.style.background = 'rgba(11, 25, 44, 0.95)';
        nav.style.boxShadow = 'none';
    }
});

document.addEventListener('DOMContentLoaded', function () {
    initDates();
    initHotelCards();
    initFooterDests();
});
