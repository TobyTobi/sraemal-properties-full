// Shared demo script. Forms, order lists and filters send a WhatsApp message.
// The default number comes from <body data-wa>. A select with data-branch can change it.
(function () {
  var wa = document.body.dataset.wa;
  function naira(n) { return '₦' + n.toLocaleString('en-NG'); }
  function numberFor(scope) {
    var b = scope.querySelector('[data-branch]');
    var o = b && b.selectedOptions[0];
    return (o && o.dataset.wa) || wa;
  }
  function openWa(num, text) { window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
  function extras(scope) {
    var lines = [];
    scope.querySelectorAll('input[name], select[name], textarea[name]').forEach(function (el) {
      if (el.classList.contains('qty') || (el.type === 'radio' && !el.checked)) return;
      if (String(el.value).trim()) lines.push(el.name + ': ' + el.value);
    });
    return lines;
  }
  function say(el, text, err) { if (!el) return; el.classList.toggle('err', !!err); el.textContent = text; }

  // Forms: each named field becomes one line.
  document.querySelectorAll('form[data-wa]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      openWa(numberFor(form), [form.dataset.wa].concat(extras(form)).join('\n'));
      say(form.querySelector('.status'), 'WhatsApp opened with your details. Press send there to finish.');
    });
  });

  // Steppers next to quantity fields.
  document.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var input = b.parentNode.querySelector('input');
      input.value = Math.max(0, (parseInt(input.value, 10) || 0) + Number(b.dataset.step));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  // Order lists: input.qty with data-name and data-price.
  document.querySelectorAll('[data-order]').forEach(function (order) {
    var totalEl = order.querySelector('.total'), items = [];
    function calc() {
      var total = 0; items = [];
      order.querySelectorAll('input.qty').forEach(function (i) {
        var q = Math.max(0, parseInt(i.value, 10) || 0), p = Number(i.dataset.price);
        if (q) { total += q * p; items.push(q + ' x ' + i.dataset.name + (p ? ' (' + naira(q * p) + ')' : '')); }
      });
      if (totalEl) totalEl.textContent = naira(total);
      var count = order.querySelector('.count'); if (count) count.textContent = items.length;
      return total;
    }
    order.addEventListener('input', calc); order.addEventListener('change', calc); calc();
    order.querySelector('.send').addEventListener('click', function () {
      var total = calc(), status = order.querySelector('.status');
      if (!items.length) { say(status, 'Add at least one item first.', true); return; }
      var missing = order.querySelector('[required]:invalid');
      if (missing) { missing.reportValidity(); return; }
      var msg = [order.dataset.order].concat(items, total ? ['Total: ' + naira(total)] : [], extras(order));
      openWa(numberFor(order), msg.join('\n'));
      say(status, 'WhatsApp opened with your order. Press send there to finish.');
    });
  });

  // Filters: buttons with data-filter show items with a matching data-cat.
  document.querySelectorAll('[data-filters]').forEach(function (bar) {
    var list = document.querySelector(bar.dataset.filters);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]'); if (!b) return;
      bar.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      var f = b.dataset.filter, shown = 0;
      list.querySelectorAll('[data-cat]').forEach(function (it) {
        var on = f === 'all' || it.dataset.cat.split(' ').indexOf(f) > -1;
        it.hidden = !on; if (on) shown++;
      });
      var live = document.querySelector(bar.dataset.count); if (live) live.textContent = shown + (shown === 1 ? ' item' : ' items') + ' shown';
    });
  });

  // Select filters: selects inside [data-select-filter] match data-* on items.
  document.querySelectorAll('[data-select-filter]').forEach(function (form) {
    var list = document.querySelector(form.dataset.selectFilter);
    var live = form.querySelector('.count-live');
    function run() {
      var shown = 0;
      list.querySelectorAll('[data-kind]').forEach(function (it) {
        var ok = true;
        form.querySelectorAll('select').forEach(function (s) {
          if (s.value && it.dataset[s.name] !== s.value && !(s.name === 'beds' && Number(it.dataset.beds) >= Number(s.value))) ok = false;
        });
        it.hidden = !ok; if (ok) shown++;
      });
      var empty = list.querySelector('.empty'); if (empty) empty.hidden = shown > 0;
      if (live) live.textContent = shown + (shown === 1 ? ' property' : ' properties') + ' match';
    }
    form.addEventListener('change', run); form.addEventListener('submit', function (e) { e.preventDefault(); run(); }); run();
  });

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
