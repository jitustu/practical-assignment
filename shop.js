(function () {
  var CURRENCY = 'BDT';
  var PRODUCTS = {
    'TOTE-001': { name: 'Handloom Tote Bag', price: 850, img: 'tote.svg', url: 'product-1.html' },
    'MUG-002': { name: 'Clay Coffee Mug', price: 450, img: 'mug.svg', url: 'product-2.html' }
  };
  window.dataLayer = window.dataLayer || [];

  // Google Tag Manager
  var id = window.SHOP_CONFIG.GTM_ID;
  if (/^GTM-[A-Z0-9]+$/.test(id) && id !== 'GTM-XXXXXXX') {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.appendChild(s);
  } else {
    console.warn('GTM is not loaded: put your container ID in config.js');
  }

  function read(store, key, fallback) {
    try { return JSON.parse(store.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function cart() { return read(localStorage, 'cart', {}); }
  function saveCart(c) { localStorage.setItem('cart', JSON.stringify(c)); }
  function lines(c) {
    return Object.keys(c).filter(function (k) { return PRODUCTS[k]; }).map(function (k) {
      return { item_id: k, item_name: PRODUCTS[k].name, price: PRODUCTS[k].price, quantity: c[k] };
    });
  }
  function total(items) { return items.reduce(function (t, i) { return t + i.price * i.quantity; }, 0); }
  function count(items) { return items.reduce(function (t, i) { return t + i.quantity; }, 0); }
  function money(n) { return '৳' + n.toLocaleString('en-US'); }

  function track(event, items, orderId) {
    var data = {
      currency: CURRENCY, value: total(items), items: items, num_items: count(items),
      content_ids: items.map(function (i) { return i.item_id; })
    };
    if (orderId) data.transaction_id = orderId;
    window.dataLayer.push({ ecommerce: null }); // clear the previous event's data
    window.dataLayer.push({ event: event, ecommerce: data });
  }

  function $(q) { return document.querySelector(q); }
  function header() {
    $('header').innerHTML = '<a class="brand" href="index.html">Desh Craft</a><nav><a href="index.html">Home</a>' +
      '<a href="cart.html">Cart (' + count(lines(cart())) + ')</a></nav>';
  }
  function summary(items) {
    return items.map(function (i) {
      return '<div class="line"><span>' + i.item_name + ' × ' + i.quantity + '</span><b>' + money(i.price * i.quantity) + '</b></div>';
    }).join('') + '<div class="line total"><span>Total</span><b>' + money(total(items)) + '</b></div>';
  }

  header();
  var page = document.body.dataset.page, main = $('main');

  if (page === 'home') {
    $('#products').innerHTML = Object.keys(PRODUCTS).map(function (k) {
      var p = PRODUCTS[k];
      return '<a class="card" href="' + p.url + '"><img src="' + p.img + '" alt="' + p.name + '"><h3>' + p.name + '</h3><p>' + money(p.price) + '</p></a>';
    }).join('');
  }

  if (page === 'product') {
    var sku = document.body.dataset.sku;
    $('#price').textContent = money(PRODUCTS[sku].price);
    track('view_item', lines((function () { var o = {}; o[sku] = 1; return o; })()));
    $('#add').onclick = function () {
      var qty = Math.min(20, Math.max(1, parseInt($('#qty').value, 10) || 1)), c = cart(), added = {};
      $('#qty').value = qty;
      c[sku] = (c[sku] || 0) + qty;
      saveCart(c);
      added[sku] = qty;
      track('add_to_cart', lines(added));
      header();
      $('#msg').innerHTML = 'Added to cart. <a href="cart.html">View cart</a>';
    };
  }

  if (page === 'cart') {
    (function render() {
      var items = lines(cart());
      if (!items.length) {
        main.innerHTML = '<h1>Your cart</h1><p>Your cart is empty.</p><a class="btn" href="index.html">Shop products</a>';
        return;
      }
      main.innerHTML = '<h1>Your cart</h1>' + items.map(function (i) {
        return '<div class="row"><img src="' + PRODUCTS[i.item_id].img + '" alt=""><div><b>' + i.item_name + '</b><br>' + money(i.price) + ' × ' + i.quantity +
          '</div><button class="link" data-remove="' + i.item_id + '">Remove</button></div>';
      }).join('') + summary(items) + '<a class="btn" href="checkout.html">Go to checkout</a>';
      main.querySelectorAll('[data-remove]').forEach(function (b) {
        b.onclick = function () { var c = cart(); delete c[b.dataset.remove]; saveCart(c); header(); render(); };
      });
    })();
  }

  if (page === 'checkout') {
    var items = lines(cart());
    if (!items.length) { location.replace('cart.html'); return; }
    $('#summary').innerHTML = summary(items);
    track('begin_checkout', items);
    $('#checkout').onsubmit = function (e) {
      e.preventDefault();
      sessionStorage.setItem('order', JSON.stringify({ id: 'DC-' + Date.now(), items: items }));
      saveCart({});
      location.href = 'thank-you.html';
    };
  }

  if (page === 'thanks') {
    var order = read(sessionStorage, 'order', null);
    if (!order) { main.innerHTML = '<h1>No recent order</h1><a class="btn" href="index.html">Shop products</a>'; return; }
    $('#order').innerHTML = '<p>Order number: <b>' + order.id + '</b></p>' + summary(order.items);
    if (!order.tracked) { // a page refresh must not count the sale twice
      track('purchase', order.items, order.id);
      order.tracked = true;
      sessionStorage.setItem('order', JSON.stringify(order));
    }
  }
})();
