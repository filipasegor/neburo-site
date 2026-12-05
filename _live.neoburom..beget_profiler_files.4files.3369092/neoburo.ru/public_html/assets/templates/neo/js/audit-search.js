/* AUDIT CHANGES DISABLED
(function () {
  var GROUPS = [
    ["залив", "затопили", "затопило", "протечка", "потоп"],
    ["пожар", "сгорел", "возгорание"],
    ["дтп", "авария", "столкновение", "осаго"],
    ["подпись", "почерк", "подписи"],
    ["доля", "ооо"],
    ["квартира", "жилье", "жильё"],
    ["наследство", "нотариус"],
    ["рецензия", "заключение"],
    ["ущерб", "убыток"],
    ["ипотека", "залог"],
    ["бизнес", "компания"],
    ["трасология", "следы"]
  ];
  var POPULAR = [804, 714, 1055, 740, 773, 738, 784, 860];
  var ENDINGS = ["иями", "ями", "ами", "ого", "ему", "ыми", "ими", "ах", "ях", "ов", "ев", "ий", "ый", "ой", "ая", "ое", "ые", "ие", "ам", "ям", "ом", "ем", "ую", "юю", "а", "я", "ы", "и", "о", "е", "у", "ю"];
  var cache = {};
  var catalog = null;
  var loadError = null;

  function track(name, detail) {
    var payload = { event: name };
    if (detail) {
      Object.keys(detail).forEach(function (key) { payload[key] = detail[key]; });
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  }

  function fold(value) {
    return String(value || "").replace(/Ё/g, "Е").replace(/ё/g, "е").toLowerCase();
  }

  function normalize(value) {
    return fold(value).replace(/[^a-zа-я0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function stem(word) {
    if (word.length < 5) return word;
    for (var i = 0; i < ENDINGS.length; i++) {
      var ending = ENDINGS[i];
      if (word.length - ending.length >= 4 && word.slice(-ending.length) === ending) return word.slice(0, -ending.length);
    }
    return word;
  }

  function tokensOf(value) {
    return normalize(value).split(" ").filter(Boolean);
  }

  function distance(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 9;
    var prev = [];
    var next = [];
    var i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      next[0] = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        next[j] = Math.min(next[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      var swap = prev; prev = next; next = swap;
    }
    return prev[b.length];
  }

  function fuzzyLimit(word) {
    if (word.length < 5) return 0;
    return word.length >= 8 ? 2 : 1;
  }

  function expand(tokens) {
    var extra = [];
    GROUPS.forEach(function (group) {
      var hit = tokens.some(function (token) {
        return group.some(function (term) {
          var folded = fold(term);
          return token === folded || stem(token) === stem(folded);
        });
      });
      if (!hit) return;
      group.forEach(function (term) {
        var folded = fold(term);
        if (tokens.indexOf(folded) === -1 && extra.indexOf(folded) === -1) extra.push(folded);
      });
    });
    return extra;
  }

  function prepare(items) {
    POPULAR.forEach(function (id, index) {
      var item = items.find(function (entry) { return entry.id === id; });
      if (item) item.priority = POPULAR.length - index;
    });
    items.forEach(function (item) {
      item._title = normalize(item.title);
      item._words = item._title.split(" ").filter(Boolean).map(stem);
      item._bag = normalize(item.title + " " + (item.category || "") + " " + (item.description || ""));
      item.keywords = item.keywords || [];
      item.synonyms = item.synonyms || [];
      GROUPS.forEach(function (group) {
        var bag = item._bag;
        var hit = group.some(function (term) { return bag.indexOf(fold(term)) >= 0; });
        if (!hit) return;
        group.forEach(function (term) {
          var folded = fold(term);
          if (bag.indexOf(folded) < 0 && item.synonyms.indexOf(folded) < 0) item.synonyms.push(folded);
        });
      });
    });
    return items;
  }

  function scoreItem(item, query, tokens, extra) {
    var title = item._title;
    var score = 0;
    var hits = 0;
    if (title === query) score += 1000;
    else if (query && title.indexOf(query) === 0) score += 720;
    else if (query && title.indexOf(query) >= 0) score += 560;
    tokens.forEach(function (token) {
      var rooted = stem(token);
      var wordHit = item._words.some(function (word) {
        if (word.length < 3 || rooted.length < 3) return false;
        if (word.indexOf(rooted) === 0 || word.indexOf(token) === 0) return true;
        if (token.length >= 5 && word.indexOf(token) >= 0) return true;
        return rooted.indexOf(word) === 0 && word.length >= rooted.length - 1;
      });
      if (wordHit) {
        score += 90 + Math.round(50 * token.length / Math.max(title.length, 1));
        hits++;
        return;
      }
      var limit = fuzzyLimit(token);
      if (!limit) return;
      var close = item._words.some(function (word) { return word.length >= 4 && distance(rooted, word) <= limit; });
      if (close) { score += 28; hits++; }
    });
    extra.forEach(function (token) {
      if (title.indexOf(token) >= 0 || item._bag.indexOf(token) >= 0) score += 46;
    });
    if (!score) return 0;
    if (tokens.length > 1 && hits < tokens.length && title.indexOf(query) < 0) score -= (tokens.length - hits) * 24;
    if (score < 24) return 0;
    score += (item.priority || 0) * 8;
    return score;
  }

  function search(raw) {
    var query = normalize(raw);
    if (cache[query]) return cache[query];
    var tokens = query ? query.split(" ") : [];
    var extra = expand(tokens);
    var found = catalog.map(function (item) {
      return { item: item, score: scoreItem(item, query, tokens, extra) };
    }).filter(function (row) { return row.score > 0; });
    found.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.title.length - b.item.title.length;
    });
    cache[query] = found.map(function (row) { return row.item; });
    return cache[query];
  }

  function highlight(text, raw) {
    var frag = document.createDocumentFragment();
    var folded = fold(text);
    var needles = [];
    normalize(raw).split(" ").filter(function (token) { return token.length >= 2; }).forEach(function (token) {
      needles.push(token);
      var rooted = stem(token);
      if (rooted.length >= 3 && needles.indexOf(rooted) < 0) needles.push(rooted);
    });
    var marks = [];
    needles.forEach(function (needle) {
      var from = 0;
      while (from < folded.length) {
        var at = folded.indexOf(needle, from);
        if (at < 0) break;
        marks.push([at, at + needle.length]);
        from = at + needle.length;
      }
    });
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    marks.forEach(function (mark) {
      var last = merged[merged.length - 1];
      if (!last || mark[0] > last[1]) merged.push(mark.slice());
      else last[1] = Math.max(last[1], mark[1]);
    });
    var cursor = 0;
    merged.forEach(function (mark) {
      if (mark[0] > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, mark[0])));
      var hit = document.createElement("mark");
      hit.className = "audit-hit";
      hit.textContent = text.slice(mark[0], mark[1]);
      frag.appendChild(hit);
      cursor = mark[1];
    });
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
    return frag;
  }

  function loadCatalog() {
    if (catalog) return Promise.resolve(catalog);
    if (loadError) return Promise.reject(loadError);
    return fetch("/assets/templates/neo/js/audit-services.json", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("index");
        return response.json();
      })
      .then(function (items) {
        catalog = prepare(items);
        return catalog;
      })
      .catch(function (error) {
        loadError = error;
        throw error;
      });
  }

  function optionRow(item, query, active) {
    var link = document.createElement("a");
    link.className = "audit-suggest-option" + (active ? " is-active" : "");
    link.href = item.url;
    link.id = "audit-opt-" + item.id;
    link.setAttribute("role", "option");
    link.setAttribute("data-id", String(item.id));
    var title = document.createElement("span");
    title.className = "audit-suggest-title";
    title.appendChild(query ? highlight(item.title, query) : document.createTextNode(item.title));
    link.appendChild(title);
    var meta = document.createElement("span");
    meta.className = "audit-suggest-meta";
    meta.textContent = item.description || item.category || "";
    if (meta.textContent) link.appendChild(meta);
    return link;
  }

  document.querySelectorAll("[data-audit-search]").forEach(function (root) {
    var input = root.querySelector("input");
    var list = root.querySelector("[data-suggest]");
    var clear = root.querySelector("[data-clear]");
    var pageMode = root.getAttribute("data-mode") === "page";
    var pageList = document.getElementById("audit-search-results");
    var pageCount = document.getElementById("audit-search-count");
    var active = -1;
    var current = [];
    var timer = 0;
    var opened = false;
    var seq = 0;

    function setExpanded(open) {
      opened = open;
      input.setAttribute("aria-expanded", open ? "true" : "false");
      list.hidden = !open;
      list.classList.toggle("is-open", open);
    }

    function note(text) {
      var box = document.createElement("div");
      box.className = "audit-suggest-note";
      box.setAttribute("role", "status");
      String(text).split("\n").forEach(function (line) {
        var p = document.createElement("p");
        p.textContent = line;
        box.appendChild(p);
      });
      return box;
    }

    function paint(items, query, status) {
      list.textContent = "";
      current = items || [];
      if (status) {
        list.appendChild(note(status));
        setExpanded(true);
        input.removeAttribute("aria-activedescendant");
        return;
      }
      var shown = current.slice(0, 6);
      shown.forEach(function (item, index) {
        list.appendChild(optionRow(item, query, index === active));
      });
      if (query && current.length > shown.length) {
        var more = document.createElement("a");
        more.className = "audit-suggest-more";
        more.href = "/test/poisk/?q=" + encodeURIComponent(query);
        more.textContent = "Показать все результаты";
        list.appendChild(more);
      }
      var chosen = list.querySelector(".is-active");
      if (chosen) input.setAttribute("aria-activedescendant", chosen.id);
      else input.removeAttribute("aria-activedescendant");
      setExpanded(shown.length > 0 || !!status);
      if (shown.length) track("search_suggestion_view", { query: query, results: current.length });
    }

    function paintPage(items, query) {
      if (!pageMode || !pageList) return;
      pageList.textContent = "";
      if (pageCount) pageCount.textContent = items.length ? "Найдено: " + items.length : "";
      if (!query) return;
      if (!items.length) {
        pageList.appendChild(note("По вашему запросу ничего не найдено\nПопробуйте изменить запрос или проверить написание"));
        track("search_no_results", { query: query, results: 0 });
        return;
      }
      items.forEach(function (item) {
        var card = document.createElement("a");
        card.className = "audit-result-card";
        card.href = item.url;
        card.addEventListener("click", function () {
          track("search_result_click", { query: query, service_id: item.id, results: items.length });
        });
        var title = document.createElement("strong");
        title.appendChild(highlight(item.title, query));
        card.appendChild(title);
        if (item.category) {
          var cat = document.createElement("span");
          cat.textContent = item.category;
          card.appendChild(cat);
        }
        if (item.description) {
          var desc = document.createElement("p");
          desc.textContent = item.description;
          card.appendChild(desc);
        }
        pageList.appendChild(card);
      });
    }

    function run(immediate) {
      var value = input.value;
      if (clear) clear.hidden = !value;
      window.clearTimeout(timer);
      var wait = immediate ? 0 : 180;
      var token = ++seq;
      if (!catalog && normalize(value).length >= 2) paint([], "", "Ищем…");
      timer = window.setTimeout(function () {
        var query = normalize(value);
        if (!query) {
          loadCatalog().then(function () {
            if (token !== seq) return;
            var popular = catalog.filter(function (item) { return item.priority > 0; }).sort(function (a, b) { return b.priority - a.priority; });
            active = -1;
            paint(popular, "", "");
            paintPage([], "");
          }).catch(function () {
            paint([], "", "Поиск временно недоступен. Попробуйте ещё раз.");
          });
          return;
        }
        if (query.length < 2) {
          active = -1;
          list.textContent = "";
          setExpanded(false);
          paintPage([], query);
          return;
        }
        track("search_input", { query: query });
        loadCatalog().then(function () {
          if (token !== seq) return;
          var found = search(value);
          active = -1;
          if (!found.length) {
            paint([], query, "По вашему запросу ничего не найдено\nПопробуйте изменить запрос или проверить написание");
            track("search_no_results", { query: query, results: 0 });
          } else paint(found, value, "");
          paintPage(found, value);
        }).catch(function () {
          paint([], "", "Поиск временно недоступен. Попробуйте ещё раз.");
        });
      }, wait);
    }

    function choose(index) {
      var item = current[index];
      if (!item) return;
      track("search_suggestion_click", { query: normalize(input.value), service_id: item.id, results: current.length });
      window.location.href = item.url;
    }

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", list.id);
    list.setAttribute("role", "listbox");

    input.addEventListener("focus", function () {
      track("search_open", {});
      run(true);
    });
    input.addEventListener("input", function () { run(false); });
    input.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!opened) return;
        event.preventDefault();
        var step = event.key === "ArrowDown" ? 1 : -1;
        var max = Math.min(current.length, 6) - 1;
        if (max < 0) return;
        active = active < 0 ? (step > 0 ? 0 : max) : Math.max(0, Math.min(max, active + step));
        paint(current, input.value, "");
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        if (active >= 0 && current[active]) {
          choose(active);
          return;
        }
        var query = normalize(input.value);
        track("search_submit", { query: query, results: current.length });
        if (query) window.location.href = "/test/poisk/?q=" + encodeURIComponent(input.value.trim());
        return;
      }
      if (event.key === "Escape") {
        setExpanded(false);
        active = -1;
      }
    });
    list.addEventListener("mousedown", function (event) { event.preventDefault(); });
    list.addEventListener("click", function (event) {
      var option = event.target.closest(".audit-suggest-option");
      if (!option) return;
      event.preventDefault();
      track("search_suggestion_click", { query: normalize(input.value), service_id: Number(option.getAttribute("data-id")), results: current.length });
      window.location.href = option.getAttribute("href");
    });
    if (clear) {
      clear.addEventListener("click", function () {
        input.value = "";
        clear.hidden = true;
        active = -1;
        track("search_clear", {});
        input.focus();
        run(true);
      });
    }
    root.querySelectorAll("[data-query]").forEach(function (button) {
      button.addEventListener("click", function () {
        input.value = button.getAttribute("data-query");
        input.focus();
        run(true);
      });
    });
    document.addEventListener("click", function (event) {
      if (!root.contains(event.target)) setExpanded(false);
    });

    var params = new URLSearchParams(window.location.search);
    if (pageMode && params.get("q")) {
      input.value = params.get("q");
      if (clear) clear.hidden = false;
      run(true);
    }
  });
})();

*/
