const display = document.getElementById("display");
const historyEl = document.getElementById("history");
const modeBtn = document.getElementById("mode-btn");
const buttons = document.getElementById("buttons");
const installBtn = document.getElementById("install-btn");

let expression = "0";
let lastAnswer = "0";
let isDeg = true;
let justCalculated = false;

// Helper Math Functions
const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

function calcSin(x) {
  const val = Math.sin(isDeg ? toRad(x) : x);
  return Math.abs(val) < 1e-12 ? 0 : val;
}

function calcCos(x) {
  const val = Math.cos(isDeg ? toRad(x) : x);
  return Math.abs(val) < 1e-12 ? 0 : val;
}

function calcTan(x) {
  const rad = isDeg ? toRad(x) : x;
  if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Undefined");
  const val = Math.tan(rad);
  return Math.abs(val) < 1e-12 ? 0 : val;
}

function calcAsin(x) {
  const val = Math.asin(x);
  return isDeg ? toDeg(val) : val;
}

function calcAcos(x) {
  const val = Math.acos(x);
  return isDeg ? toDeg(val) : val;
}

function calcAtan(x) {
  const val = Math.atan(x);
  return isDeg ? toDeg(val) : val;
}

function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) throw new Error("Invalid Factorial");
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function updateDisplay() {
  display.value = expression;
  display.scrollLeft = display.scrollWidth;
}

function appendValue(val) {
  const isOperator = ["+", "−", "×", "÷", "%", "^", "^2", "^(-1)", "!"].includes(val);

  if (expression === "Error" || (justCalculated && !isOperator)) {
    expression = "";
  }
  justCalculated = false;

  if (expression === "0" && !isOperator && val !== ".") {
    expression = val;
  } else {
    expression += val;
  }
  updateDisplay();
}

function handleBackspace() {
  if (expression === "Error") {
    expression = "0";
    updateDisplay();
    return;
  }

  const tokens = ["asin(", "acos(", "atan(", "sin(", "cos(", "tan(", "log(", "ln(", "√(", "^(-1)"];
  for (const token of tokens) {
    if (expression.endsWith(token)) {
      expression = expression.slice(0, -token.length) || "0";
      updateDisplay();
      return;
    }
  }

  expression = expression.slice(0, -1) || "0";
  updateDisplay();
}

function evaluateExpression(expr) {
  let parsed = expr;

  // Implicit multiplication (e.g. 2π, 2(3), 5sin(30))
  parsed = parsed.replace(/(\d|π|e|\)|!)(?=\(|π|\be\b|asin|acos|atan|sin|cos|tan|log|ln|√)/g, "$1*");

  // Replace symbols & functions
  parsed = parsed
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "Math.PI")
    .replace(/\be(?![+-]?\d)\b/g, "Math.E")
    .replace(/\basin\(/g, "calcAsin(")
    .replace(/\bacos\(/g, "calcAcos(")
    .replace(/\batan\(/g, "calcAtan(")
    .replace(/\bsin\(/g, "calcSin(")
    .replace(/\bcos\(/g, "calcCos(")
    .replace(/\btan\(/g, "calcTan(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/√\(/g, "Math.sqrt(")
    .replace(/\^/g, "**");

  // Handle factorial (e.g. 5! or (2+3)!)
  while (/(\d+(?:\.\d+)?|\([^()]+\))!/.test(parsed)) {
    parsed = parsed.replace(/(\d+(?:\.\d+)?|\([^()]+\))!/g, "factorial($1)");
  }

  // Handle percentage (e.g., 50% -> (50/100))
  parsed = parsed.replace(/(\d+(?:\.\d+)?|\([^()]+\))%/g, "($1/100)");

  // Auto-close missing parentheses
  const openCount = (parsed.match(/\(/g) || []).length;
  const closeCount = (parsed.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    parsed += ")".repeat(openCount - closeCount);
  }

  const fn = new Function(
    "calcSin", "calcCos", "calcTan", "calcAsin", "calcAcos", "calcAtan", "factorial",
    `return (${parsed});`
  );

  const result = fn(calcSin, calcCos, calcTan, calcAsin, calcAcos, calcAtan, factorial);

  if (typeof result !== "number" || Number.isNaN(result) || !Number.isFinite(result)) {
    throw new Error("Math Error");
  }

  return parseFloat(result.toPrecision(12));
}

function calculate() {
  try {
    const result = evaluateExpression(expression);
    historyEl.textContent = `${expression} =`;
    lastAnswer = String(result);
    expression = lastAnswer;
    justCalculated = true;
  } catch {
    historyEl.textContent = expression;
    expression = "Error";
    justCalculated = true;
  }
  updateDisplay();
}

// Button Click Events
buttons.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const val = btn.dataset.val;
  const action = btn.dataset.action;

  if (val !== undefined) {
    appendValue(val);
  } else if (action === "clear") {
    expression = "0";
    historyEl.textContent = "";
    justCalculated = false;
    updateDisplay();
  } else if (action === "backspace") {
    handleBackspace();
  } else if (action === "calculate") {
    calculate();
  } else if (action === "ans") {
    appendValue(lastAnswer);
  }
});

// DEG / RAD Toggle
modeBtn.addEventListener("click", () => {
  isDeg = !isDeg;
  modeBtn.textContent = isDeg ? "DEG" : "RAD";
});

// Keyboard Support
document.addEventListener("keydown", (e) => {
  if (e.key >= "0" && e.key <= "9") appendValue(e.key);
  else if (e.key === ".") appendValue(".");
  else if (e.key === "+") appendValue("+");
  else if (e.key === "-") appendValue("−");
  else if (e.key === "*") appendValue("×");
  else if (e.key === "/") { e.preventDefault(); appendValue("÷"); }
  else if (e.key === "^") appendValue("^");
  else if (e.key === "(" || e.key === ")") appendValue(e.key);
  else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); calculate(); }
  else if (e.key === "Backspace") handleBackspace();
  else if (e.key === "Escape") {
    expression = "0";
    historyEl.textContent = "";
    updateDisplay();
  }
});

// PWA Service Worker Registration
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.error("SW registration failed:", err);
    });
  });
}

// Custom Install Prompt Button
let deferredPrompt;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.classList.remove("hidden");
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.classList.add("hidden");
});