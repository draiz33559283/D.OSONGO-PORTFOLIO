(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* Mobile drawer */
  const toggle = $("#navToggle");
  const menu = $("#navMenu");
  const backdrop = $("#backdrop");

  const setMenu = (open) => {
    menu.classList.toggle("open", open);
    backdrop.classList.toggle("show", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $("i", toggle).className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
  };

  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  backdrop.addEventListener("click", () => setMenu(false));
  $$("a", menu).forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* Header state and active link */
  const header = $("#siteHeader");
  const links = $$(".nav-links a");
  const sections = links.map((link) => $(link.getAttribute("href")));

  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 20);
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let current = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = i;
    });
    if (atBottom) current = sections.length - 1;
    links.forEach((link, i) => {
      link.classList.toggle("active", i === current);
      if (i === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* JSON card tabs (arrow-key accessible) */
  const tabs = $$('[role="tab"]');
  const selectTab = (tab) => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !active;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });

  /* Copy the visible JSON */
  const copyButton = $("#copyJson");
  const copyLabel = $("span", copyButton);
  let copyTimer;
  copyButton.addEventListener("click", async () => {
    const panel = $('[role="tabpanel"]:not([hidden])');
    try {
      await navigator.clipboard.writeText(panel.textContent);
      copyLabel.textContent = "Copied";
    } catch (error) {
      copyLabel.textContent = "Copy failed";
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyLabel.textContent = "Copy"; }, 1800);
  });

  /* Project filters */
  const filters = $$("[data-filter]");
  const projects = $$(".project");
  const filterStatus = $("#filterStatus");
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      let shown = 0;
      projects.forEach((project) => {
        const match = filter === "all" || project.dataset.category.split(" ").includes(filter);
        project.hidden = !match;
        if (match) shown += 1;
      });
      filterStatus.textContent = `${shown} project${shown === 1 ? "" : "s"} shown`;
    });
  });

  /* Scroll reveal */
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    $$(".reveal").forEach((el) => observer.observe(el));
  }

  /* On small screens, start with only the first credential group open */
  if (window.matchMedia("(max-width: 720px)").matches) {
    $$("details.cred").slice(1).forEach((group) => { group.open = false; });
  }

  $("#year").textContent = new Date().getFullYear();
})();

/* ===== Interactive layer ===== */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* Scroll progress and back-to-top */
  const progress = $("#progress");
  const toTop = $("#toTop");
  const track = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    toTop.classList.toggle("show", window.scrollY > 600);
  };
  window.addEventListener("scroll", track, { passive: true });
  toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));
  track();

  /* Animated network background */
  const canvas = $("#netCanvas");
  const ctx = canvas.getContext("2d");
  let nodes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  const pointer = { x: -999, y: -999 };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    nodes.forEach((a, i) => {
      if (!calm) {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;
      }
      ctx.fillStyle = "#00f3ff";
      ctx.fillRect(a.x - 1, a.y - 1, 2, 2);
      for (const b of [...nodes.slice(i + 1), pointer]) {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > 130) continue;
        ctx.strokeStyle = `rgba(0, 243, 255, ${0.22 * (1 - distance / 130)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    });
    if (!calm) frame = requestAnimationFrame(draw);
  };

  const resize = () => {
    cancelAnimationFrame(frame);
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(80, Math.round((width * height) / 18000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35
    }));
    draw();
  };
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; });
  resize();

  /* Typed command line */
  const typed = $("#typed");
  const commands = [
    "integrate --core T24 --rails TPH,RTGS",
    "migrate --from LD,MM --to AA",
    "publish SSI.V.SMS.JMS.PUBLISH",
    "optimise COB --diagnose jBC,TAFJ",
    "automate network --api REST"
  ];
  if (!calm) {
    let line = 0;
    let length = commands[0].length;
    let deleting = true;
    const type = () => {
      length += deleting ? -1 : 1;
      typed.textContent = commands[line].slice(0, length);
      let wait = deleting ? 25 : 55;
      if (!deleting && length === commands[line].length) { deleting = true; wait = 2000; }
      else if (deleting && length === 0) { deleting = false; line = (line + 1) % commands.length; wait = 300; }
      setTimeout(type, wait);
    };
    setTimeout(type, 2500);
  }

  /* Count-up statistics */
  if (!calm && "IntersectionObserver" in window) {
    const counter = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        counter.unobserve(entry.target);
        const target = Number(entry.target.dataset.count);
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / 1100);
          entry.target.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    });
    $$("[data-count]").forEach((el) => counter.observe(el));
  }

  /* Cursor spotlight and hero card tilt */
  if (finePointer) {
    $$(".card, .case, .project, .cred, .contact, .stat").forEach((el) => {
      el.classList.add("spot");
      el.addEventListener("pointermove", (e) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - box.left}px`);
        el.style.setProperty("--my", `${e.clientY - box.top}px`);
      });
    });
    const card = $(".code-card");
    if (!calm) {
      card.addEventListener("pointermove", (e) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 7}deg`);
        card.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 7}deg`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    }
  }

  /* Transaction flow simulator (illustrative, no network calls) */
  const scenarios = {
    sms: [
      ["fa-building-columns", "T24 Core", "FUNDS.TRANSFER authorised. Ref FT-DEMO-001, USD 50.00"],
      ["fa-code", "AUTH.ROUTINE", "SSI.V.SMS.JMS.PUBLISH builds the JSON alert, account masked 100****01"],
      ["fa-layer-group", "ActiveMQ", "CALLJ producer publishes to t24SmsOutboundQueue"],
      ["fa-leaf", "Spring Boot", "Consumer reads the alert from the queue"],
      ["fa-comment-sms", "Customer", "SMS: your account was debited USD 50.00"]
    ],
    ussd: [
      ["fa-mobile-screen", "Handset", "Dial *384*7421#, choose 1: Check Account Balance"],
      ["fa-leaf", "USSD API", "POST /api/ussd/callback  text=1"],
      ["fa-layer-group", "OFS Queue", "ENQUIRY.SELECT sent with a correlation ID"],
      ["fa-building-columns", "T24 Core", "Enquiry reply returned: available balance USD 1,250.00"],
      ["fa-mobile-screen", "Handset", "END Available Balance: USD 1,250.00"]
    ],
    atm: [
      ["fa-credit-card", "ATM", "0200 withdrawal request, DE3=010000, DE4=000000005000"],
      ["fa-shuffle", "ISO Switch", "Frame unpacked, STAN recorded for reversal"],
      ["fa-layer-group", "OFS Queue", "FUNDS.TRANSFER input message queued"],
      ["fa-building-columns", "T24 Core", "Transfer posted. Ref FT-DEMO-002"],
      ["fa-receipt", "ATM", "0210 response, DE39=00 approved, receipt printed"]
    ],
    reversal: [
      ["fa-credit-card", "ATM", "0420 reversal advice, DE90=original STAN"],
      ["fa-shuffle", "ISO Switch", "Original FT reference found for the STAN"],
      ["fa-layer-group", "OFS Queue", "FUNDS.TRANSFER reverse request queued"],
      ["fa-building-columns", "T24 Core", "Original transfer reversed"],
      ["fa-receipt", "ATM", "0430 response, DE39=00 reversal accepted"]
    ],
    rest: [
      ["fa-lock", "REST Gateway", "POST /api/v1/banking/transfers/internal + X-API-Key + Bearer"],
      ["fa-fingerprint", "Idempotency", "SHA-256 payload fingerprint verified (no duplicate debit)"],
      ["fa-layer-group", "OFS Queue", "FUNDS.TRANSFER,SSI.SMS queued with X-Correlation-ID"],
      ["fa-building-columns", "T24 Core", "Transfer committed. Ref FT-DEMO-004 (HTTP 200)"],
      ["fa-comment-sms", "SMS 13394", "Real-time debit receipt & OTP security channel active"]
    ],
    mpesa: [
      ["fa-mobile-screen", "Parent", "PayBill C2B payment KES 15,000 â€¢ Acc: KHS#1001"],
      ["fa-money-bill-transfer", "Daraja C2B", "POST /api/payments/mpesa/c2b/confirm (TransID QK89X21)"],
      ["fa-shield-halved", "Tenant Router", "Matched school code KHS and learner Adm #1001"],
      ["fa-building-columns", "Double-Entry GL", "DR 1100-MPESA-CLEARING / CR 1300-STUDENT-AR"],
      ["fa-receipt", "Official Receipt", "Fee balance updated & printable PDF receipt issued"]
    ],

  };

  const flow = $("#flow");
  const output = $("#console");
  const runButton = $("#runSim");
  const scenarioButtons = $$("[data-scenario]");
  let selected = "sms";
  let timers = [];

  const reset = (name) => {
    timers.forEach(clearTimeout);
    timers = [];
    selected = name;
    runButton.disabled = false;
    output.textContent = "Ready. Press Run.";
    flow.textContent = "";
    scenarios[name].map(([icon, label]) => {
      const item = document.createElement("li");
      const symbol = document.createElement("i");
      symbol.className = `fa-solid ${icon}`;
      symbol.setAttribute("aria-hidden", "true");
      item.appendChild(symbol);
      item.appendChild(document.createTextNode(label));
      return item;
    }).forEach((item) => flow.appendChild(item));
    scenarioButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scenario === name)));
  };

  scenarioButtons.forEach((b) => b.addEventListener("click", () => reset(b.dataset.scenario)));
  runButton.addEventListener("click", () => {
    reset(selected);
    runButton.disabled = true;
    output.textContent = "";
    const items = $$("li", flow);
    const delay = calm ? 0 : 800;
    scenarios[selected].forEach(([, label, message], i) => {
      timers.push(setTimeout(() => {
        items.forEach((item, j) => {
          item.classList.toggle("done", j < i);
          item.classList.toggle("active", j === i);
        });
        output.textContent += `[${i + 1}/${items.length}] ${label.padEnd(13)} ${message}\n`;
        output.scrollTop = output.scrollHeight;
      }, i * delay));
    });
    timers.push(setTimeout(() => {
      items.forEach((item) => { item.classList.remove("active"); item.classList.add("done"); });
      output.textContent += "âœ” Flow complete (simulation)";
      output.scrollTop = output.scrollHeight;
      runButton.disabled = false;
    }, scenarios[selected].length * delay));
  });
  reset("sms");

  /* Certification search */
  const search = $("#certSearch");
  const count = $("#certCount");
  const groups = $$("details.cred");
  let openBefore = null;
  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();
    if (query && !openBefore) openBefore = groups.map((g) => g.open);
    let found = 0;
    groups.forEach((group) => {
      const groupMatch = $("h3", group).textContent.toLowerCase().includes(query);
      let visible = 0;
      $$("li", group).forEach((item) => {
        const match = groupMatch || $("span", item).textContent.toLowerCase().includes(query);
        item.hidden = !match;
        if (match) visible += 1;
      });
      group.hidden = visible === 0;
      if (query) group.open = true;
      found += visible;
    });
    count.textContent = query ? `${found} match${found === 1 ? "" : "es"}` : "";
    if (!query && openBefore) {
      groups.forEach((g, i) => { g.open = openBefore[i]; });
      openBefore = null;
    }
  });

  /* Toast */
  const toast = $("#toast");
  let toastTimer;
  const notify = (text) => {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };

  /* Command palette */
  const palette = $("#palette");
  const input = $("#paletteInput");
  const list = $("#paletteList");
  const go = (id) => () => document.getElementById(id).scrollIntoView();
  const visit = (url) => () => {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  };
  const actions = [
    ["fa-user", "Go to About", go("about")],
    ["fa-building-columns", "Go to Engagements", go("engagements")],
    ["fa-diagram-project", "Go to Architecture", go("architecture")],
    ["fa-certificate", "Go to Credentials", go("credentials")],
    ["fa-envelope", "Go to Contact", go("contact")],
    ["fa-play", "Run the transaction simulator", () => { go("flow")(); runButton.click(); }],
    ["fa-file-lines", "Request resume and documentation", () => $("[data-request]").click()],
    ["fa-comment", "Chat on WhatsApp", visit("https://wa.me/254790080461")],
    ["fa-code-branch", "Open GitHub profile", visit("https://github.com/draiz33559283")],
    ["fa-graduation-cap", "Launch MasomoDesk ERP (Live)", visit("https://masomodesk.vercel.app/")],
    ["fa-code", "Open MasomoDesk GitHub repo", visit("https://github.com/draiz33559283")],
    ["fa-copy", "Copy email address", async () => {
      try {
        await navigator.clipboard.writeText("draizosongo@gmail.com");
        notify("Email copied");
      } catch (error) {
        notify("draizosongo@gmail.com");
      }
    }]
  ];
  let matches = [];
  let index = 0;

  const highlight = () => $$("button", list).forEach((b, i) => {
    b.classList.toggle("selected", i === index);
    if (i === index) b.scrollIntoView({ block: "nearest" });
  });
  const run = (action) => { palette.close(); action[2](); };
  const render = () => {
    matches = actions.filter((a) => a[1].toLowerCase().includes(input.value.trim().toLowerCase()));
    index = 0;
    list.textContent = "";
    matches.map((action) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const symbol = document.createElement("i");
      button.type = "button";
      symbol.className = `fa-solid ${action[0]}`;
      symbol.setAttribute("aria-hidden", "true");
      button.appendChild(symbol);
      button.appendChild(document.createTextNode(action[1]));
      button.addEventListener("click", () => run(action));
      item.appendChild(button);
      return item;
    }).forEach((item) => list.appendChild(item));
    highlight();
  };
  const openPalette = () => {
    if (palette.open || !palette.showModal) return;
    input.value = "";
    render();
    palette.showModal();
    input.focus();
  };

  $("#openPalette").addEventListener("click", openPalette);
  input.addEventListener("input", render);
  palette.addEventListener("click", (e) => { if (e.target === palette) palette.close(); });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPalette();
      return;
    }
    if (!palette.open || !matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      index = (index + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      highlight();
    } else if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      run(matches[index]);
    }
  });
})();

/* ===== Resume request and older-browser support ===== */
(() => {
  "use strict";

  const probe = document.createElement("div");
  probe.style.display = "flex";
  probe.style.flexDirection = "column";
  probe.style.rowGap = "1px";
  probe.appendChild(document.createElement("div"));
  probe.appendChild(document.createElement("div"));
  document.body.appendChild(probe);
  if (probe.scrollHeight !== 1) document.documentElement.classList.add("no-flexgap");
  document.body.removeChild(probe);

  const dialog = document.getElementById("requestDialog");
  const form = document.getElementById("requestForm");
  if (!dialog.showModal) return; /* the links stay as plain email links */

  Array.from(document.querySelectorAll("[data-request]")).forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      dialog.showModal();
    });
  });
  document.getElementById("closeRequest").addEventListener("click", () => dialog.close());

  let method = "gmail";
  Array.from(form.querySelectorAll('[type="submit"]')).forEach((button) => {
    button.addEventListener("click", () => { method = button.value; });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const boxes = Array.from(form.querySelectorAll('[name="doc"]'));
    const wanted = boxes.filter((box) => box.checked).map((box) => box.value);
    boxes[0].setCustomValidity(wanted.length ? "" : "Choose at least one document.");
    if (!form.reportValidity()) return;

    const name = form.elements.name.value.trim();
    const company = form.elements.company.value.trim();
    const message = form.elements.message.value.trim();
    const subject = `Request: ${wanted.join(" and ")} (${name})`;
    const body = [
      "Hello Denish,",
      "",
      `Please share your ${wanted.join(" and ").toLowerCase()}.`,
      message,
      "",
      "Regards,",
      name,
      company
    ].join("\n");
    const to = "draizosongo@gmail.com";
    const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const link = document.createElement("a");
    if (method === "gmail") {
      link.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else {
      link.href = `mailto:${to}?${query}`;
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    dialog.close();
  });

  Array.from(form.querySelectorAll('[name="doc"]')).forEach((box) => {
    box.addEventListener("change", () => form.querySelector('[name="doc"]').setCustomValidity(""));
  });
})();