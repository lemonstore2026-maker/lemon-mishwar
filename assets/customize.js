/* ليمون مشوار — تخصيص الواجهة بالسحب والإفلات.
   الترتيب/الإخفاء/أيقونات البطاقات تُحفظ في localStorage على هذا الجهاز فقط:
   التطبيق ستاتيك بلا خادم، فالتخصيص لا ينتقل لجهاز آخر ولا يراه غيرك.
   الأيقونات كلها SVG من مكتبة LEMON 2027 المركزية — أيقونة معتمدة لكل وظيفة. */
(function () {
  "use strict";
  var SPRITE = "assets/lemon-2027-icons/sprite.svg";
  var STORE_KEY = "lemon-mishwar.customize.v1";

  function icon(name, size, variant) {
    if (window.LemonIcons) {
      return window.LemonIcons.icon(name, { size: size || 20, variant: variant || "outline", sprite: SPRITE });
    }
    return '<svg class="lemon-icon lemon-icon--' + (size || 20) + '" aria-hidden="true"><use href="' +
      SPRITE + "#lemon-" + name + "-" + (variant || "outline") + '"/></svg>';
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* أيقونات معتمدة من المكتبة المركزية يمكن اختيارها للبطاقات السريعة */
  var ICON_CHOICES = [
    ["tuktuk", "توكتوك"], ["cat-mishwar", "ليمون مشوار"], ["route", "مسار"],
    ["location", "موقع"], ["map", "خريطة"], ["clock", "وقت"],
    ["wallet", "محفظة"], ["star", "نجمة"], ["shield", "أمان"],
    ["whatsapp", "واتساب"], ["phone", "تليفون"], ["user", "سائق/مستخدم"],
    ["users", "مجموعة"], ["clipboard", "طلبات"], ["dashboard", "إدارة"],
    ["home", "رئيسية"], ["support", "دعم"], ["check", "تم"]
  ];
  var ICON_OK = {};
  ICON_CHOICES.forEach(function (c) { ICON_OK[c[0]] = true; });

  var GROUPS = [
    { id: "nav", axis: "x", container: "nav.mainnav", rows: "#czRowsNav" },
    { id: "sections", axis: "y", container: "#view-home", rows: "#czRowsSections" },
    { id: "quick", axis: "x", container: "#quickGrid", rows: "#czRowsQuick" }
  ];

  var items = {};   // id -> {el, group, label, icon}
  var defaults = null;
  var state = null;
  var customizing = false;

  function collect() {
    GROUPS.forEach(function (g) {
      g.el = $(g.container);
      g.rowsEl = $(g.rows);
      if (g.el) g.el.setAttribute("data-cz-axis", g.axis);
      g.ids = $all(":scope > [data-custom-id]", g.el).map(function (el) {
        var id = el.getAttribute("data-custom-id");
        items[id] = {
          el: el, group: g.id,
          label: el.getAttribute("data-cz-label") || id,
          icon: el.getAttribute("data-cz-icon") || "grid"
        };
        return id;
      });
    });
  }
  function defaultState() {
    var s = { version: 1, groups: {}, icons: {} };
    GROUPS.forEach(function (g) {
      s.groups[g.id] = { order: g.ids.slice(), hidden: [] };
    });
    GROUPS[2].ids.forEach(function (id) { s.icons[id] = items[id].icon; });
    return s;
  }
  function sanitize(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== "object") return s;
    GROUPS.forEach(function (g) {
      var saved = raw.groups && raw.groups[g.id];
      if (!saved) return;
      var order = (saved.order || []).filter(function (id) { return g.ids.indexOf(id) > -1; });
      g.ids.forEach(function (id) { if (order.indexOf(id) === -1) order.push(id); });
      var hidden = (saved.hidden || []).filter(function (id) { return g.ids.indexOf(id) > -1; });
      if (hidden.length >= g.ids.length) hidden = hidden.slice(0, g.ids.length - 1);
      s.groups[g.id] = { order: order, hidden: hidden };
    });
    if (raw.icons) {
      Object.keys(s.icons).forEach(function (id) {
        if (ICON_OK[raw.icons[id]]) s.icons[id] = raw.icons[id];
      });
    }
    return s;
  }
  function load() {
    try { return sanitize(JSON.parse(localStorage.getItem(STORE_KEY) || "null")); }
    catch (e) { return defaultState(); }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* وضع خاص: يبقى التخصيص للجلسة */ }
  }

  function announce(msg) {
    var live = $("#czLive"), status = $("#czStatus");
    if (live) live.textContent = msg;
    if (status) status.textContent = msg;
  }
  function groupOf(id) { return GROUPS.filter(function (g) { return g.id === items[id].group; })[0]; }
  function isHidden(id) { return state.groups[items[id].group].hidden.indexOf(id) > -1; }

  /* ---------- تطبيق الحالة على الصفحة ---------- */
  function applyState(focusSel) {
    GROUPS.forEach(function (g) {
      var st = state.groups[g.id];
      st.order.forEach(function (id) {
        var el = items[id].el;
        g.el.appendChild(el);
        el.setAttribute("data-custom-hidden", st.hidden.indexOf(id) > -1 ? "true" : "false");
        updateEye(el, id);
      });
    });
    Object.keys(state.icons).forEach(function (id) {
      var use = items[id].el.querySelector(".q-ic use");
      if (use) use.setAttribute("href", SPRITE + "#lemon-" + state.icons[id] + "-duotone");
      items[id].icon = state.icons[id];
    });
    renderManager();
    if (focusSel) {
      var f = $(focusSel);
      if (f) f.focus();
    }
  }
  function updateEye(scopeEl, id) {
    var btn = scopeEl.querySelector(".cz-eye");
    if (!btn) return;
    var hidden = isHidden(id);
    btn.innerHTML = icon(hidden ? "eye-off" : "eye", 20);
    btn.setAttribute("aria-pressed", hidden ? "true" : "false");
    btn.setAttribute("aria-label", (hidden ? "إظهار " : "إخفاء ") + items[id].label);
    btn.title = hidden ? "إظهار" : "إخفاء";
  }

  /* ---------- أدوات على العنصر نفسه (مقبض سحب + عين) ---------- */
  function buildTools() {
    Object.keys(items).forEach(function (id) {
      var it = items[id];
      var tools = document.createElement("div");
      tools.className = "cz-tools" + (it.group === "nav" ? "" : " cz-tools--abs");
      tools.innerHTML =
        '<button type="button" class="cz-tool-btn cz-handle" data-cz-handle="' + id + '" aria-pressed="false" ' +
        'aria-label="سحب لترتيب: ' + it.label + '" title="اسحب للترتيب — أو مسافة ثم الأسهم">' + icon("drag-handle", 20) + "</button>" +
        '<button type="button" class="cz-tool-btn cz-eye" data-cz-eye="' + id + '"></button>';
      it.el.appendChild(tools);
    });
  }

  /* ---------- لوحة الإدارة ---------- */
  function renderManager() {
    GROUPS.forEach(function (g) {
      if (!g.rowsEl) return;
      var st = state.groups[g.id];
      g.rowsEl.innerHTML = "";
      st.order.forEach(function (id, idx) {
        var it = items[id], hidden = st.hidden.indexOf(id) > -1;
        var row = document.createElement("div");
        row.className = "cz-row" + (hidden ? " is-hidden" : "");
        row.setAttribute("data-cz-row", id);
        var iconName = g.id === "quick" ? state.icons[id] : it.icon;
        var html =
          '<button type="button" class="cz-tool-btn cz-handle" data-cz-handle="' + id + '" data-cz-source="manager" aria-pressed="false" ' +
          'aria-label="سحب لترتيب: ' + it.label + '" title="اسحب للترتيب — أو مسافة ثم الأسهم">' + icon("drag-handle", 20) + "</button>" +
          '<span class="cz-row-ic">' + icon(iconName, 24, g.id === "quick" ? "duotone" : "outline") + "</span>" +
          '<span class="cz-row-name">' + it.label + (hidden ? ' <span class="cz-hidden-tag">مخفية</span>' : "") + "</span>";
        if (g.id === "quick") {
          html += '<label class="cz-sr-only" for="czIcon-' + id + '">أيقونة ' + it.label + "</label>" +
            '<select id="czIcon-' + id + '" data-cz-icon-select="' + id + '">' +
            ICON_CHOICES.map(function (c) {
              return '<option value="' + c[0] + '"' + (state.icons[id] === c[0] ? " selected" : "") + ">" + c[1] + "</option>";
            }).join("") + "</select>";
        }
        html +=
          '<button type="button" class="cz-move-btn" data-cz-move="' + id + '" data-dir="-1" ' + (idx === 0 ? "disabled " : "") +
          'aria-label="نقل ' + it.label + ' لأعلى/للأمام" title="لأمام">' + icon("arrow-right", 20) + "</button>" +
          '<button type="button" class="cz-move-btn" data-cz-move="' + id + '" data-dir="1" ' + (idx === st.order.length - 1 ? "disabled " : "") +
          'aria-label="نقل ' + it.label + ' لأسفل/للخلف" title="للخلف">' + icon("arrow-left", 20) + "</button>" +
          '<button type="button" class="cz-tool-btn cz-eye" data-cz-eye="' + id + '" data-cz-source="manager"></button>';
        row.innerHTML = html;
        g.rowsEl.appendChild(row);
        updateEye(row, id);
      });
    });
    bindManager();
  }

  function moveInOrder(id, dir, focusSel) {
    var g = groupOf(id), order = state.groups[g.id].order;
    var i = order.indexOf(id), j = i + dir;
    if (j < 0 || j >= order.length) return false;
    order.splice(i, 1); order.splice(j, 0, id);
    save(); applyState(focusSel);
    announce("تم نقل «" + items[id].label + "» إلى الموضع " + (j + 1) + " من " + order.length + ". اتحفظ على الجهاز.");
    return true;
  }
  function toggleHidden(id, focusSel) {
    var g = groupOf(id), st = state.groups[g.id];
    var i = st.hidden.indexOf(id);
    if (i === -1 && st.hidden.length >= g.ids.length - 1) {
      announce("لازم يفضل عنصر واحد ظاهر على الأقل في كل مجموعة.");
      return;
    }
    if (i === -1) st.hidden.push(id); else st.hidden.splice(i, 1);
    save(); applyState(focusSel);
    announce((i === -1 ? "تم إخفاء «" : "تم إظهار «") + items[id].label + "». اتحفظ على الجهاز.");
  }

  function bindManager() {
    $all("[data-cz-move]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-cz-move");
        moveInOrder(id, parseInt(btn.getAttribute("data-dir"), 10),
          '[data-cz-move="' + id + '"][data-dir="' + btn.getAttribute("data-dir") + '"]');
      });
    });
    $all("[data-cz-icon-select]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-cz-icon-select");
        if (!ICON_OK[sel.value]) return;
        state.icons[id] = sel.value;
        save(); applyState('[data-cz-icon-select="' + id + '"]');
        announce("تم تغيير أيقونة «" + items[id].label + "» من مكتبة LEMON 2027. اتحفظ على الجهاز.");
      });
    });
    bindHandlesAndEyes(document);
  }

  /* ---------- السحب بالمؤشر (ماوس + لمس) ولوحة المفاتيح ---------- */
  var drag = null;
  var suppressClick = false;

  function siblingsOf(itemEl, source) {
    var sel = source === "manager" ? ":scope > [data-cz-row]" : ":scope > [data-custom-id]";
    return $all(sel, itemEl.parentElement);
  }
  function idOf(el, source) {
    return el.getAttribute(source === "manager" ? "data-cz-row" : "data-custom-id");
  }
  function clearIndicators(container) {
    $all(".cz-drop-before,.cz-drop-after", container).forEach(function (el) {
      el.classList.remove("cz-drop-before", "cz-drop-after");
    });
  }

  function startDrag(e, handle, id, source) {
    var itemEl = source === "manager" ? handle.closest("[data-cz-row]") : items[id].el;
    drag = {
      id: id, source: source, handle: handle, itemEl: itemEl,
      container: itemEl.parentElement, axis: groupOf(id).axis,
      startX: e.clientX, startY: e.clientY, active: false, ghost: null,
      originalOrder: siblingsOf(itemEl, source).map(function (el) { return idOf(el, source); })
    };
    /* مستمعات على النافذة: نقل العنصر في DOM يحرّر pointer capture من المقبض،
       فحدث الإفلات لازم يوصل مهما كان العنصر تحت المؤشر */
    window.addEventListener("pointermove", dragMove);
    window.addEventListener("pointerup", dragUp);
    window.addEventListener("pointercancel", dragCancel);
  }
  function dragUp() { endDrag(true); }
  function dragCancel() { endDrag(false); }
  function activateDrag(e) {
    drag.active = true;
    /* لقطة ثابتة لمواضع الأشقاء: الحساب منها يمنع اهتزاز موضع الإفلات
       اللي بيحصل لو نقلنا العنصر حيًا أثناء السحب */
    drag.snapshot = siblingsOf(drag.itemEl, drag.source)
      .filter(function (el) { return el !== drag.itemEl; })
      .map(function (el) { return { el: el, rect: el.getBoundingClientRect() }; });
    drag.target = null; drag.before = true;
    document.body.classList.add("cz-dragging-active");
    drag.itemEl.classList.add("cz-dragging");
    var ghost = document.createElement("div");
    ghost.className = "cz-ghost";
    ghost.innerHTML = icon("drag-handle", 18) + "<span></span>";
    ghost.querySelector("span").textContent = items[drag.id].label;
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    moveGhost(e);
  }
  function moveGhost(e) {
    if (drag.ghost) { drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px"; }
  }
  function dragMove(e) {
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7) return;
      activateDrag(e);
    }
    e.preventDefault();
    moveGhost(e);
    if (!drag.snapshot.length) return;
    var nearest = null, best = Infinity;
    drag.snapshot.forEach(function (s) {
      var r = s.rect;
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var d = dx * dx + dy * dy;
      if (d < best) { best = d; nearest = s; }
    });
    var before;
    if (drag.axis === "y") before = e.clientY < nearest.rect.top + nearest.rect.height / 2;
    else before = e.clientX > nearest.rect.left + nearest.rect.width / 2; /* RTL: قبل = ناحية اليمين */
    drag.target = nearest.el; drag.before = before;
    clearIndicators(drag.container);
    nearest.el.classList.add(before ? "cz-drop-before" : "cz-drop-after");
  }
  function endDrag(commit) {
    if (!drag) return;
    var d = drag; drag = null;
    window.removeEventListener("pointermove", dragMove);
    window.removeEventListener("pointerup", dragUp);
    window.removeEventListener("pointercancel", dragCancel);
    document.body.classList.remove("cz-dragging-active");
    if (d.ghost) d.ghost.remove();
    d.itemEl.classList.remove("cz-dragging");
    clearIndicators(d.container);
    if (!d.active) return;
    suppressClick = true;
    setTimeout(function () { suppressClick = false; }, 250);
    if (!commit) {
      announce("تم إلغاء السحب، الترتيب زي ما هو.");
      return;
    }
    if (d.target && d.target !== d.itemEl) {
      if (d.before) d.container.insertBefore(d.itemEl, d.target);
      else d.container.insertBefore(d.itemEl, d.target.nextSibling);
    }
    var order = siblingsOf(d.itemEl, d.source).map(function (el) { return idOf(el, d.source); });
    state.groups[items[d.id].group].order = order;
    save(); applyState();
    announce("تم نقل «" + items[d.id].label + "» إلى الموضع " + (order.indexOf(d.id) + 1) +
      " من " + order.length + ". اتحفظ على الجهاز.");
  }

  var grabbed = null; /* {id, source} للسحب بلوحة المفاتيح */
  function setGrabbed(handle, id, source, on) {
    grabbed = on ? { id: id, source: source } : null;
    $all("[data-cz-handle]").forEach(function (h) { h.setAttribute("aria-pressed", "false"); });
    if (on && handle) handle.setAttribute("aria-pressed", "true");
    var el = source === "manager" ? (handle && handle.closest("[data-cz-row]")) : items[id].el;
    $all(".cz-dragging").forEach(function (x) { x.classList.remove("cz-dragging"); });
    if (on && el) el.classList.add("cz-dragging");
  }
  function handleKeydown(e, handle, id, source) {
    var key = e.key;
    if (key === " " || key === "Enter") {
      e.preventDefault();
      if (grabbed && grabbed.id === id && grabbed.source === source) {
        setGrabbed(handle, id, source, false);
        announce("تم تثبيت «" + items[id].label + "» في مكانه. اتحفظ على الجهاز.");
      } else {
        setGrabbed(handle, id, source, true);
        announce("تم الإمساك بـ«" + items[id].label + "». حرّكه بالأسهم، ومسافة للتثبيت، وEsc للإلغاء.");
      }
      return;
    }
    if (key === "Escape" && grabbed) {
      e.preventDefault();
      setGrabbed(handle, id, source, false);
      announce("تم إلغاء الإمساك.");
      return;
    }
    if (!grabbed || grabbed.id !== id) return;
    var dir = 0;
    if (key === "ArrowDown" || key === "ArrowLeft") dir = 1;       /* RTL: شمال = التالي */
    else if (key === "ArrowUp" || key === "ArrowRight") dir = -1;  /* RTL: يمين = السابق */
    else if (key === "Home" || key === "End") {
      e.preventDefault();
      var order = state.groups[items[id].group].order;
      order.splice(order.indexOf(id), 1);
      if (key === "Home") order.unshift(id); else order.push(id);
      save();
      applyState(handleSelector(id, source));
      var h = $(handleSelector(id, source));
      if (h) { grabbed = { id: id, source: source }; h.setAttribute("aria-pressed", "true"); markGrabbedEl(id, source, h); }
      announce("تم نقل «" + items[id].label + "» إلى الموضع " + (order.indexOf(id) + 1) + " من " + order.length + ".");
      return;
    } else return;
    e.preventDefault();
    if (moveInOrder(id, dir, handleSelector(id, source))) {
      var nh = $(handleSelector(id, source));
      if (nh) { grabbed = { id: id, source: source }; nh.setAttribute("aria-pressed", "true"); markGrabbedEl(id, source, nh); }
    } else {
      announce("«" + items[id].label + "» وصل لآخر موضع في الاتجاه ده.");
    }
  }
  function handleSelector(id, source) {
    return '[data-cz-handle="' + id + '"]' + (source === "manager" ? '[data-cz-source="manager"]' : ":not([data-cz-source])");
  }
  function markGrabbedEl(id, source, handle) {
    var el = source === "manager" ? handle.closest("[data-cz-row]") : items[id].el;
    if (el) el.classList.add("cz-dragging");
  }

  function bindHandlesAndEyes(root) {
    $all("[data-cz-handle]:not([data-cz-bound])", root).forEach(function (handle) {
      handle.setAttribute("data-cz-bound", "1");
      var id = handle.getAttribute("data-cz-handle");
      var source = handle.getAttribute("data-cz-source") === "manager" ? "manager" : "page";
      handle.addEventListener("pointerdown", function (e) {
        if (!customizing || (e.button !== undefined && e.button > 0)) return;
        e.preventDefault();
        startDrag(e, handle, id, source);
      });
      handle.addEventListener("keydown", function (e) { handleKeydown(e, handle, id, source); });
      handle.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); });
    });
    $all("[data-cz-eye]:not([data-cz-bound])", root).forEach(function (btn) {
      btn.setAttribute("data-cz-bound", "1");
      btn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var id = btn.getAttribute("data-cz-eye");
        var source = btn.getAttribute("data-cz-source") === "manager" ? "manager" : "page";
        toggleHidden(id, source === "manager"
          ? '[data-cz-eye="' + id + '"][data-cz-source="manager"]'
          : '[data-cz-eye="' + id + '"]:not([data-cz-source])');
      });
    });
  }

  /* ---------- وضع التخصيص ---------- */
  function setCustomizing(on) {
    customizing = on;
    document.body.classList.toggle("customizing", on);
    var panel = $("#czPanel"), btn = $("#customizeBtn");
    if (panel) panel.classList.toggle("hidden", !on);
    if (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.innerHTML = icon(on ? "check" : "edit", 18) + "<span>" + (on ? "إنهاء التخصيص" : "تخصيص") + "</span>";
    }
    if (!on && grabbed) setGrabbed(null, grabbed.id, grabbed.source, false);
    if (on) announce("وضع التخصيص مفعّل: اسحب من المقبض، أو استخدم الأسهم بعد المسافة، والعين للإخفاء والإظهار.");
  }

  function init() {
    if (!$("#czPanel")) return;
    collect();
    defaults = defaultState();
    state = load();
    buildTools();
    applyState();
    bindHandlesAndEyes(document);

    var btn = $("#customizeBtn");
    if (btn) btn.addEventListener("click", function () { setCustomizing(!customizing); });
    var done = $("#czDoneBtn");
    if (done) done.addEventListener("click", function () {
      setCustomizing(false);
      if (btn) btn.focus();
    });
    var reset = $("#czResetBtn"), armed = false, armTimer = null;
    if (reset) reset.addEventListener("click", function () {
      if (!armed) {
        armed = true;
        reset.innerHTML = icon("alert", 18) + "<span>متأكد؟ دوس تاني للاستعادة</span>";
        armTimer = setTimeout(function () {
          armed = false;
          reset.innerHTML = icon("refresh", 18) + "<span>استعادة الترتيب الافتراضي</span>";
        }, 4000);
        return;
      }
      clearTimeout(armTimer); armed = false;
      reset.innerHTML = icon("refresh", 18) + "<span>استعادة الترتيب الافتراضي</span>";
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      state = JSON.parse(JSON.stringify(defaults));
      save(); applyState("#czResetBtn");
      announce("تمت استعادة الترتيب والأيقونات الافتراضية، واتحفظ على الجهاز.");
    });

    /* في وضع التخصيص: منع التنقل/الإرسال بالغلط أثناء الترتيب على الرئيسية والتنقل */
    document.addEventListener("click", function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
      if (!customizing) return;
      if (e.target.closest(".cz-tools") || e.target.closest("#czPanel") || e.target.closest("#customizeBtn")) return;
      if (e.target.closest("#view-home") || e.target.closest("nav.mainnav")) {
        e.preventDefault(); e.stopPropagation();
      }
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drag && drag.active) endDrag(false);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
