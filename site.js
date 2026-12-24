// Northway Sourcing: menu, scroll-to-form and the contact form.
(function () {
  var CONTACT_EMAIL = "bujar@northwaysourcing.com";
  // Delivery: with a Web3Forms access key the request is posted to CONTACT_EMAIL.
  // Without one, the visitor's own email app opens with the request filled in.
  var WEB3FORMS_KEY = "";
  var ENDPOINT = "https://api.web3forms.com/submit";

  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("main-nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  // "Request a quote" scrolls to the form and puts the cursor in the Name field.
  document.getElementById("quote-cta").addEventListener("click", function (e) {
    e.preventDefault();
    setMenu(false);
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("contact").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    document.getElementById("quote-name").focus({ preventScroll: true });
  });

  var form = document.getElementById("quote-form");
  var ok = document.getElementById("quote-ok");
  var fail = document.getElementById("quote-fail");
  var failLink = fail.querySelector("a");
  var mail = document.getElementById("quote-mail");
  var mailLink = mail.querySelector("a");
  var button = document.getElementById("quote-submit");
  var label = document.getElementById("quote-submit-label");
  var rules = [
    { name: "name", label: "Name", max: 100 },
    { name: "company", label: "Company", max: 150 },
    { name: "email", label: "Work email", max: 255, email: true },
    { name: "country", label: "Country", max: 100 },
    { name: "message", label: "A description of what you need sourced", max: 3000 }
  ];
  function field(name) { return document.getElementById("quote-" + name); }
  function setError(name, text) {
    var input = field(name), span = document.getElementById("quote-" + name + "-error");
    span.textContent = text || "";
    span.hidden = !text;
    if (text) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", span.id); }
    else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); }
  }
  function check(rule) {
    var value = field(rule.name).value.trim();
    if (!value) return rule.label + " is required";
    if (value.length > rule.max) return rule.label + " is too long";
    if (rule.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return "Enter a valid email address";
    return "";
  }
  rules.forEach(function (rule) {
    field(rule.name).addEventListener("input", function () {
      setError(rule.name, "");
      ok.hidden = true; fail.hidden = true; mail.hidden = true;
    });
  });

  var sending = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    ok.hidden = true; fail.hidden = true; mail.hidden = true;
    var first = null;
    rules.forEach(function (rule) {
      var text = check(rule);
      setError(rule.name, text);
      if (text && !first) first = rule.name;
    });
    if (first) { field(first).focus(); return; }
    // Hidden field a person leaves empty; filled in by bots. Nothing is sent for them.
    if (document.getElementById("quote-website").value) { form.reset(); ok.hidden = false; return; }

    var data = {
      access_key: WEB3FORMS_KEY,
      subject: "New sourcing request from the Northway Sourcing website",
      from_name: "Northway Sourcing website",
      replyto: field("email").value.trim(),
      Name: field("name").value.trim(),
      Company: field("company").value.trim(),
      "Work email": field("email").value.trim(),
      Country: field("country").value.trim(),
      "What they need sourced": field("message").value.trim()
    };
    // If delivery fails, the error message links to an email with the request already filled in.
    var body = "Name: " + data.Name + "\nCompany: " + data.Company + "\nWork email: " + data["Work email"] +
      "\nCountry: " + data.Country + "\n\nWhat we need sourced:\n" + data["What they need sourced"];
    failLink.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Sourcing quote request") +
      "&body=" + encodeURIComponent(body);
    if (!WEB3FORMS_KEY) {
      mailLink.href = failLink.href;
      mail.hidden = false;
      window.location.href = failLink.href;
      return;
    }
    sending = true; button.disabled = true; label.textContent = "Sending\u2026";
    // Give up after 15 seconds so the visitor is never left waiting.
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 15000);
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
      signal: abort.signal
    })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)); })
      .then(function (json) {
        // Success is shown only when the delivery service confirms it.
        if (json && json.success === true) { form.reset(); ok.hidden = false; }
        else { fail.hidden = false; }
      })
      .catch(function () { fail.hidden = false; })
      .then(function () { clearTimeout(timer); sending = false; button.disabled = false; label.textContent = "Send request"; });
  });
})();
