(function () {
  "use strict";

  const config = window.WHEEL_CONFIG;
  const svgNS = "http://www.w3.org/2000/svg";
  const labels = [...config.labels];
  const step = 360 / labels.length;

  const elements = {
    wheelBase: document.getElementById("wheel-base"),
    wheelLabels: document.getElementById("wheel-labels"),
    highlight: document.getElementById("highlight-wedge"),
    rivets: document.getElementById("outer-rivets"),
    pointerTip: document.getElementById("pointer-tip"),
    targetSelect: document.getElementById("target-select"),
    spinButton: document.getElementById("spin-button"),
    nextButton: document.getElementById("next-button"),
    resetButton: document.getElementById("reset-button"),
    fullscreenButton: document.getElementById("fullscreen-button"),
    captureButton: document.getElementById("capture-button"),
    restoreUi: document.getElementById("restore-ui"),
    status: document.getElementById("status"),
    stageShell: document.querySelector(".stage-shell"),
    headerArt: document.getElementById("header-art"),
    footerArt: document.getElementById("footer-art"),
  };

  const state = {
    angle: 0,
    targetIndex: labels.indexOf(config.defaultTarget),
    sequenceIndex: 0,
    spinning: false,
    animationFrame: 0,
  };

  function createSvgElement(tag, attributes = {}) {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  }

  function polarToCartesian(cx, cy, radius, angleDegrees) {
    const radians = ((angleDegrees - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(radians),
      y: cy + radius * Math.sin(radians),
    };
  }

  function annularSectorPath(cx, cy, innerRadius, outerRadius, startAngle, endAngle) {
    const outerStart = polarToCartesian(cx, cy, outerRadius, endAngle);
    const outerEnd = polarToCartesian(cx, cy, outerRadius, startAngle);
    const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);
    const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;

    return [
      `M ${outerStart.x} ${outerStart.y}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 0 ${outerEnd.x} ${outerEnd.y}`,
      `L ${innerStart.x} ${innerStart.y}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 1 ${innerEnd.x} ${innerEnd.y}`,
      "Z",
    ].join(" ");
  }

  function normalizeAngle(angle) {
    return ((angle % 360) + 360) % 360;
  }

  function angularError(actual, expected) {
    const delta = normalizeAngle(actual - expected);
    return Math.min(delta, 360 - delta);
  }

  function setRotation(angle) {
    state.angle = angle;
    const transform = `rotate(${angle} ${config.wheel.centerX} ${config.wheel.centerY})`;
    elements.wheelBase.setAttribute("transform", transform);
    elements.wheelLabels.setAttribute("transform", transform);

    if (config.motion.pointerTick && config.visibility.pointerTick && state.spinning) {
      const phase = normalizeAngle(angle) % step;
      const normalizedPhase = phase / step;
      const flick = normalizedPhase < 0.14 ? -3.2 * (1 - normalizedPhase / 0.14) : 0;
      elements.pointerTip.setAttribute("transform", `rotate(${flick} 540 548)`);
    } else {
      elements.pointerTip.removeAttribute("transform");
    }
  }

  function buildWheel() {
    const { centerX, centerY, innerRadius, outerRadius, labelRadius } = config.wheel;
    const sectorInset = 0.34;

    labels.forEach((label, index) => {
      const centerAngle = index * step;
      const startAngle = centerAngle - step / 2 + sectorInset;
      const endAngle = centerAngle + step / 2 - sectorInset;
      const sector = createSvgElement("path", {
        d: annularSectorPath(centerX, centerY, innerRadius, outerRadius, startAngle, endAngle),
        fill: index % 2 === 0 ? "#bda477" : "#90795b",
        stroke: "#3a2a20",
        "stroke-width": 2.2,
      });
      if (config.visibility.grain) sector.setAttribute("filter", "url(#paperGrain)");
      elements.wheelBase.appendChild(sector);

      const dividerEnd = polarToCartesian(centerX, centerY, outerRadius, startAngle);
      const dividerStart = polarToCartesian(centerX, centerY, innerRadius, startAngle);
      elements.wheelBase.appendChild(
        createSvgElement("line", {
          x1: dividerStart.x,
          y1: dividerStart.y,
          x2: dividerEnd.x,
          y2: dividerEnd.y,
          stroke: "#221811",
          "stroke-opacity": 0.72,
          "stroke-width": 2,
        }),
      );

      const labelPosition = polarToCartesian(centerX, centerY, labelRadius, centerAngle);
      let labelRotation = centerAngle - 90;
      if (centerAngle > 180) labelRotation += 180;

      const text = createSvgElement("text", {
        x: labelPosition.x,
        y: labelPosition.y,
        class: "sector-label",
        transform: `rotate(${labelRotation} ${labelPosition.x} ${labelPosition.y})`,
        "font-size": label.length > 12 ? config.typography.longLabelFontSize : config.typography.fontSize,
        "letter-spacing": config.typography.tracking,
      });
      text.textContent = label;
      elements.wheelLabels.appendChild(text);
    });

    elements.wheelBase.appendChild(
      createSvgElement("circle", {
        cx: centerX,
        cy: centerY,
        r: outerRadius,
        fill: "none",
        stroke: "#271a12",
        "stroke-width": 8,
      }),
    );
    elements.wheelBase.appendChild(
      createSvgElement("circle", {
        cx: centerX,
        cy: centerY,
        r: innerRadius,
        fill: "none",
        stroke: "#5d4028",
        "stroke-width": 7,
      }),
    );

    elements.highlight.setAttribute(
      "d",
      annularSectorPath(centerX, centerY, innerRadius, outerRadius, -step / 2 + sectorInset, step / 2 - sectorInset),
    );

    for (let angle = 0; angle < 360; angle += 10) {
      const point = polarToCartesian(centerX, centerY, 453, angle);
      elements.rivets.appendChild(
        createSvgElement("circle", {
          cx: point.x,
          cy: point.y,
          r: 7.2,
          fill: "url(#brassGradient)",
          stroke: "#140d09",
          "stroke-width": 2,
        }),
      );
    }
  }

  function buildControls() {
    labels.forEach((label, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = label;
      elements.targetSelect.appendChild(option);
    });
    elements.targetSelect.value = String(Math.max(0, state.targetIndex));
  }

  function setControlsDisabled(disabled) {
    elements.targetSelect.disabled = disabled;
    elements.spinButton.disabled = disabled;
    elements.nextButton.disabled = disabled;
    elements.resetButton.disabled = disabled;
  }

  function updateStatus(text) {
    elements.status.textContent = text;
  }

  function easedProgress(progress) {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    return 1 - Math.pow(1 - progress, 4.4);
  }

  function shouldReduceMotion() {
    return (
      config.motion.respectReducedMotion &&
      !document.body.classList.contains("capture-mode") &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function spinToIndex(index, options = {}) {
    if (state.spinning || index < 0 || index >= labels.length) return Promise.resolve(false);

    const targetNormalized = normalizeAngle(-index * step);
    const currentNormalized = normalizeAngle(state.angle);
    const forwardDelta = normalizeAngle(targetNormalized - currentNormalized);
    const turns = Number.isFinite(options.turns) ? options.turns : config.motion.fullRotations;
    const startAngle = state.angle;
    const targetAngle = startAngle + turns * 360 + forwardDelta;
    const duration = shouldReduceMotion() ? 1 : options.durationMs ?? config.motion.durationMs;
    const overshoot = options.overshootDegrees ?? config.motion.overshootDegrees;

    state.spinning = true;
    state.targetIndex = index;
    elements.targetSelect.value = String(index);
    setControlsDisabled(true);
    updateStatus(`Spinning to ${labels[index]}`);

    return new Promise((resolve) => {
      const startedAt = performance.now();

      function frame(now) {
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = easedProgress(progress);
        const settleWindow = progress < 0.76 ? 0 : Math.sin(((progress - 0.76) / 0.24) * Math.PI);
        const angle = startAngle + (targetAngle - startAngle) * eased + overshoot * settleWindow;
        setRotation(angle);

        if (progress < 1) {
          state.animationFrame = requestAnimationFrame(frame);
          return;
        }

        setRotation(targetAngle);
        state.spinning = false;
        state.animationFrame = 0;
        setControlsDisabled(false);
        const error = angularError(normalizeAngle(state.angle), targetNormalized);
        updateStatus(`${labels[index]} · error ${error.toFixed(3)}°`);
        resolve(true);
      }

      state.animationFrame = requestAnimationFrame(frame);
    });
  }

  function spinSelected() {
    return spinToIndex(Number(elements.targetSelect.value));
  }

  function spinNext() {
    const sequence = config.scriptedSequence;
    const label = sequence[state.sequenceIndex % sequence.length];
    state.sequenceIndex += 1;
    const index = labels.indexOf(label);
    if (index >= 0) return spinToIndex(index);
    return spinSelected();
  }

  function resetWheel() {
    if (state.spinning) return;
    state.sequenceIndex = 0;
    state.targetIndex = labels.indexOf(config.defaultTarget);
    elements.targetSelect.value = String(Math.max(0, state.targetIndex));
    setRotation(0);
    updateStatus("Ready");
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await elements.stageShell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      updateStatus("Fullscreen unavailable");
    }
  }

  function setCaptureMode(enabled) {
    document.body.classList.toggle("capture-mode", enabled);
    elements.captureButton.textContent = enabled ? "Show UI" : "Hide UI for capture";
  }

  function toggleCaptureMode() {
    setCaptureMode(!document.body.classList.contains("capture-mode"));
  }

  function onKeyDown(event) {
    if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLButtonElement) return;
    const key = event.key.toLowerCase();
    if (event.code === "Space") {
      event.preventDefault();
      spinNext();
    } else if (key === "r") {
      resetWheel();
    } else if (key === "f") {
      toggleFullscreen();
    } else if (key === "h") {
      toggleCaptureMode();
    }
  }

  function applyVisibilityConfig() {
    elements.headerArt.hidden = !config.visibility.titles;
    elements.footerArt.hidden = !config.visibility.titles;
    document.getElementById("wheel-stage").classList.toggle("grain-disabled", !config.visibility.grain);
  }

  function bindEvents() {
    elements.targetSelect.addEventListener("change", () => {
      state.targetIndex = Number(elements.targetSelect.value);
      updateStatus(`Target: ${labels[state.targetIndex]}`);
    });
    elements.spinButton.addEventListener("click", spinSelected);
    elements.nextButton.addEventListener("click", spinNext);
    elements.resetButton.addEventListener("click", resetWheel);
    elements.fullscreenButton.addEventListener("click", toggleFullscreen);
    elements.captureButton.addEventListener("click", toggleCaptureMode);
    elements.restoreUi.addEventListener("click", () => setCaptureMode(false));
    document.addEventListener("keydown", onKeyDown);
  }

  function verifyGeometry() {
    const results = labels.map((label, index) => {
      const expected = normalizeAngle(-index * step);
      return { label, index, expectedAngle: expected, error: angularError(expected, expected) };
    });
    return {
      passed: results.every((result) => result.error < 0.25),
      sectorCount: labels.length,
      step,
      results,
    };
  }

  buildWheel();
  buildControls();
  applyVisibilityConfig();
  bindEvents();
  resetWheel();

  window.reasonWheel = Object.freeze({
    spinTo: (label) => spinToIndex(labels.indexOf(label)),
    spinToIndex,
    reset: resetWheel,
    setCaptureMode,
    verifyGeometry,
    getState: () => ({
      angle: state.angle,
      normalizedAngle: normalizeAngle(state.angle),
      targetIndex: state.targetIndex,
      targetLabel: labels[state.targetIndex],
      spinning: state.spinning,
      synchronized:
        elements.wheelBase.getAttribute("transform") === elements.wheelLabels.getAttribute("transform"),
    }),
  });
})();
