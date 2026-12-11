(() => {
  "use strict";

  const languageButton = document.getElementById("languageToggle");
  let language = "en";

  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next;
    document.querySelectorAll("[data-en],[data-ru]").forEach((element) => {
      const value = element.dataset[next];
      if (value !== undefined) element.textContent = value;
    });
    document.querySelectorAll("[data-en-html],[data-ru-html]").forEach((element) => {
      const value = element.dataset[next + "Html"];
      if (value !== undefined) element.innerHTML = value;
    });
    languageButton.textContent = next === "en" ? "RU" : "EN";
    languageButton.setAttribute("aria-label", next === "en" ? "Switch to Russian" : "Switch to English");
  }

  languageButton.addEventListener("click", () => setLanguage(language === "en" ? "ru" : "en"));

  const menuButton = document.getElementById("menuToggle");
  const nav = document.getElementById("mainNav");
  menuButton.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open menu");
  }));

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealItems.forEach((element) => observer.observe(element));
  } else {
    revealItems.forEach((element) => element.classList.add("visible"));
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const aura = document.getElementById("cursorAura");
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null;

  if (ctx && !reduceMotion) {
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    let stars = [];
    let bolts = [];
    let sparks = [];
    let previousPointer = null;
    let lastBoltAt = 0;
    let animationFrame = 0;

    const random = (min, max) => min + Math.random() * (max - min);

    function resizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = coarsePointer ? 65 : Math.min(150, Math.round(width * height / 8500));
      stars = Array.from({ length: count }, () => ({
        x: random(0, width),
        y: random(0, height),
        size: random(0.35, 1.35),
        phase: random(0, Math.PI * 2),
        speed: random(0.00035, 0.0012),
        tint: Math.random()
      }));
    }

    function makeJaggedPath(x1, y1, x2, y2, segments, spread) {
      const points = [{ x: x1, y: y1 }];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.hypot(dx, dy) || 1;
      const nx = -dy / length;
      const ny = dx / length;
      for (let i = 1; i < segments; i += 1) {
        const t = i / segments;
        const falloff = Math.sin(t * Math.PI);
        const offset = random(-spread, spread) * falloff;
        points.push({
          x: x1 + dx * t + nx * offset,
          y: y1 + dy * t + ny * offset
        });
      }
      points.push({ x: x2, y: y2 });
      return points;
    }

    function createBolt(x1, y1, x2, y2, strength) {
      const distance = Math.hypot(x2 - x1, y2 - y1);
      if (distance < 8) return;
      const segments = Math.max(5, Math.min(13, Math.round(distance / 12)));
      const main = makeJaggedPath(x1, y1, x2, y2, segments, Math.min(24, distance * 0.23));
      const branches = [];
      const branchCount = distance > 50 ? 2 : 1;
      for (let i = 0; i < branchCount; i += 1) {
        const pointIndex = Math.floor(random(2, Math.max(3, main.length - 2)));
        const origin = main[pointIndex];
        const angle = Math.atan2(y2 - y1, x2 - x1) + random(-1.45, 1.45);
        const branchLength = random(13, Math.min(54, distance * 0.62 + 12));
        const endX = origin.x + Math.cos(angle) * branchLength;
        const endY = origin.y + Math.sin(angle) * branchLength;
        branches.push(makeJaggedPath(origin.x, origin.y, endX, endY, 4, 8));
      }
      bolts.push({ main, branches, born: performance.now(), life: random(170, 285), strength });
      if (bolts.length > 24) bolts.splice(0, bolts.length - 24);

      const end = main[main.length - 1];
      for (let i = 0; i < 3; i += 1) {
        sparks.push({
          x: end.x,
          y: end.y,
          vx: random(-1.8, 1.8),
          vy: random(-1.8, 1.8),
          born: performance.now(),
          life: random(120, 240),
          size: random(0.8, 2.2)
        });
      }
    }

    function strokePath(points, color, widthValue, glow, alpha) {
      if (!points || points.length < 2) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthValue;
      ctx.shadowColor = glow;
      ctx.shadowBlur = widthValue > 1.3 ? 15 : 8;
      ctx.stroke();
      ctx.restore();
    }

    function render(now) {
      ctx.clearRect(0, 0, width, height);

      for (const star of stars) {
        const twinkle = 0.32 + (Math.sin(now * star.speed + star.phase) + 1) * 0.28;
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = star.tint > 0.7 ? "#d8c7ff" : (star.tint > 0.35 ? "#a8eaff" : "#f4f7ff");
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const gradientColors = ["#e4fcff", "#8de9ff", "#b8a8ff", "#ffd0ed"];
      bolts = bolts.filter((bolt) => now - bolt.born < bolt.life);
      for (const bolt of bolts) {
        const progress = (now - bolt.born) / bolt.life;
        const alpha = (1 - progress) * bolt.strength;
        const start = bolt.main[0];
        const end = bolt.main[bolt.main.length - 1];
        const grad = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
        grad.addColorStop(0, gradientColors[1]);
        grad.addColorStop(0.52, gradientColors[2]);
        grad.addColorStop(1, gradientColors[3]);
        strokePath(bolt.main, grad, 2.1, "#9beaff", alpha);
        strokePath(bolt.main, "rgba(255,255,255,.95)", 0.85, "#ffffff", alpha * 0.9);
        for (const branch of bolt.branches) {
          strokePath(branch, "#a9eaff", 1.1, "#a9eaff", alpha * 0.72);
          strokePath(branch, "rgba(255,255,255,.85)", 0.45, "#ffffff", alpha * 0.65);
        }
      }

      sparks = sparks.filter((spark) => now - spark.born < spark.life);
      for (const spark of sparks) {
        const elapsed = (now - spark.born) / 1000;
        const alpha = 1 - (now - spark.born) / spark.life;
        const x = spark.x + spark.vx * elapsed * 55;
        const y = spark.y + spark.vy * elapsed * 55;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#e7faff";
        ctx.shadowColor = "#9feaff";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, spark.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      animationFrame = window.requestAnimationFrame(render);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });
    animationFrame = window.requestAnimationFrame(render);

    if (!coarsePointer && aura) {
      document.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        aura.style.opacity = "1";
        aura.style.transform = "translate(" + event.clientX + "px," + event.clientY + "px) translate(-50%,-50%)";
        const current = { x: event.clientX, y: event.clientY };
        if (previousPointer) {
          const dx = current.x - previousPointer.x;
          const dy = current.y - previousPointer.y;
          const distance = Math.hypot(dx, dy);
          const now = performance.now();
          if (distance > 13 && now - lastBoltAt > 18) {
            createBolt(previousPointer.x, previousPointer.y, current.x, current.y, random(0.65, 1));
            if (distance > 38 && Math.random() > 0.35) {
              const side = Math.random() > 0.5 ? 1 : -1;
              const px = -dy / (distance || 1);
              const py = dx / (distance || 1);
              createBolt(
                previousPointer.x + px * side * random(5, 16),
                previousPointer.y + py * side * random(5, 16),
                current.x + px * side * random(9, 25),
                current.y + py * side * random(9, 25),
                0.58
              );
            }
            lastBoltAt = now;
          }
        }
        previousPointer = current;
      }, { passive: true });
      document.addEventListener("pointerleave", () => {
        aura.style.opacity = "0";
        previousPointer = null;
      });
    }

    window.addEventListener("pagehide", () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
    }, { once: true });
  }

  if (!coarsePointer && !reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        card.style.setProperty("--rx", ((0.5 - y) * 3.2).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((x - 0.5) * 4.2).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "50%");
      });
    });
  }
})();