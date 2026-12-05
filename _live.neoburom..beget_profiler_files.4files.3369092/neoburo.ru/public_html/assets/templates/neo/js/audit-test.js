/* AUDIT CHANGES DISABLED
(function () {
  var defaults = document.getElementById("audit-defaults");
  var audienceInput = document.querySelector("#audit-form input[name=audience]");
  var situationInput = document.querySelector("#audit-form input[name=situation]");
  var formatInput = document.querySelector("#audit-form input[name=contact_method]");
  if (defaults && audienceInput && !audienceInput.value) {
    audienceInput.value = defaults.getAttribute("data-audience") || "";
  }
  if (defaults && situationInput && !situationInput.value) {
    situationInput.value = defaults.getAttribute("data-situation") || "";
  }

  document.querySelectorAll("[data-set-format]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (formatInput) formatInput.value = button.getAttribute("data-set-format");
      var form = document.getElementById("audit-form");
      if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  var phone = document.querySelector("#audit-form input[name=phone]");
  if (phone) {
    phone.addEventListener("input", function () {
      var digits = phone.value.replace(/\D/g, "");
      if (digits.charAt(0) === "8") digits = "7" + digits.slice(1);
      if (digits.charAt(0) !== "7") digits = "7" + digits;
      digits = digits.slice(0, 11);
      var out = "+7";
      if (digits.length > 1) out += " (" + digits.slice(1, 4);
      if (digits.length >= 4) out += ")";
      if (digits.length >= 5) out += " " + digits.slice(4, 7);
      if (digits.length >= 8) out += "-" + digits.slice(7, 9);
      if (digits.length >= 10) out += "-" + digits.slice(9, 11);
      phone.value = out;
    });
  }

  var params = new URLSearchParams(window.location.search);
  var audience = params.get("audience") || (defaults && defaults.getAttribute("data-audience")) || "private";
  document.querySelectorAll("[data-audience-link]").forEach(function (link) {
    link.classList.toggle("is-active", link.getAttribute("data-audience-link") === audience);
  });

  var list = document.getElementById("audit-podbor-list");
  if (list) {
    var cards = Array.prototype.slice.call(list.children);
    var weight = { primary: 0, extra: 1, no: 2 };
    var rankText = { primary: "Подходит в первую очередь", extra: "Может подойти" };
    function rankOf(card) {
      var key = card.getAttribute("data-" + audience);
      return Object.prototype.hasOwnProperty.call(weight, key) ? weight[key] : 2;
    }
    cards.sort(function (a, b) {
      return rankOf(a) - rankOf(b);
    });
    cards.forEach(function (card) {
      var rank = card.getAttribute("data-" + audience) || "no";
      list.appendChild(card);
      card.hidden = rank === "no";
      card.classList.toggle("is-extra", rank === "extra");
      var label = card.querySelector(".audit-pick-rank");
      if (label) label.textContent = rankText[rank] || "";
    });
    document.querySelectorAll("[data-audience-label]").forEach(function (node) {
      node.hidden = node.getAttribute("data-audience-label") !== audience;
    });
  }

  var result = document.getElementById("audit-wizard-result");
  document.querySelectorAll(".audit-services").forEach(function (services) {
    var label = services.querySelector(".audit-services-label");
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    function setOpen(open) {
      if (open) {
        document.querySelectorAll(".audit-services.is-open").forEach(function (other) {
          if (other !== services) {
            other.classList.remove("is-open");
            var otherLabel = other.querySelector(".audit-services-label");
            if (otherLabel) otherLabel.setAttribute("aria-expanded", "false");
          }
        });
      }
      services.classList.toggle("is-open", open);
      if (label) label.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (!fine && label) {
      label.addEventListener("click", function (event) {
        event.preventDefault();
        setOpen(!services.classList.contains("is-open"));
      });
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    document.querySelectorAll(".audit-services.is-open").forEach(function (services) {
      services.classList.remove("is-open");
      var label = services.querySelector(".audit-services-label");
      if (label) label.setAttribute("aria-expanded", "false");
    });
  });

  document.querySelectorAll("[data-wizard]").forEach(function (box) {
    box.addEventListener("change", function () {
      var selected = box.querySelector("input[name=wizard_case]:checked");
      if (!selected || !result) return;
      result.hidden = false;
      result.innerHTML = "<strong>Что обсудить со специалистом</strong>" + selected.getAttribute("data-result");
      if (situationInput) situationInput.value = selected.value;
    });
  });
})();

*/
