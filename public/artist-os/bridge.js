/*
 * BELENTANI ARTIST-OS — bridge.js (ruby-v1)
 * Puente "vivo" autocontenido para las experiencias estáticas (omega-living.html).
 * Sin dependencias externas. Defensivo: nunca interrumpe la escena Three.js.
 * Tema: data-belentani-os-theme="ruby" | "cyan" | "gold".
 */
(function () {
  "use strict";

  var THEMES = {
    ruby: { accent: "#ff003c", glow: "rgba(255,0,60,.55)" },
    cyan: { accent: "#65f7ff", glow: "rgba(101,247,255,.5)" },
    gold: { accent: "#ffd45c", glow: "rgba(255,212,92,.5)" }
  };

  function resolveTheme() {
    var script = document.currentScript;
    var name = (script && script.getAttribute("data-belentani-os-theme")) || "ruby";
    return THEMES[name] || THEMES.ruby;
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    root.style.setProperty("--belentani-accent", theme.accent);
    root.style.setProperty("--belentani-glow", theme.glow);
    root.setAttribute("data-belentani-os", "alive");
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function startPulse(theme) {
    if (prefersReducedMotion()) return;
    var root = document.documentElement;
    var start = performance.now();
    var last = 0;

    function frame(now) {
      if (now - last < 120) {
        requestAnimationFrame(frame);
        return;
      }
      last = now;
      var t = (now - start) / 1000;
      var pulse = 0.5 + 0.5 * Math.sin(t * 1.35);
      root.style.setProperty("--belentani-pulse", pulse.toFixed(3));
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function exposeApi(theme) {
    var api = {
      version: "ruby-v1",
      theme: theme,
      pulse: function () {
        var root = document.documentElement;
        root.classList.remove("belentani-pulse-once");
        void root.offsetWidth;
        root.classList.add("belentani-pulse-once");
      },
      destroy: function () {
        delete window.BelentaniOS;
      }
    };
    window.BelentaniOS = api;
  }

  function boot() {
    try {
      var theme = resolveTheme();
      applyTheme(theme);
      startPulse(theme);
      exposeApi(theme);
      document.dispatchEvent(new CustomEvent("belentani:os-ready", { detail: { version: "ruby-v1" } }));
    } catch (error) {
      if (window.console && console.warn) {
        console.warn("[BelentaniOS] bridge no-op:", error);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();