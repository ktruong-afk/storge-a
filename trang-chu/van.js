// "bàn", part by part, the way the app and the grade 1 book spell it
(() => {
  const steps = [["a", "a"], ["n", "nờ"], ["an", "an"], ["b", "bờ"], ["an", "an"], ["ban", "ban"], ["\u0300", "huyền"], ["ban\u0300", "bàn"]];
  const word = document.querySelector(".tieng"), says = document.querySelector(".doc"), next = document.getElementById("tiep"), again = document.getElementById("lai");
  let at = 0;
  const seen = (k) => steps.slice(0, at + 1).some(([p]) => p.includes(k));
  function draw() {
    const [part, text] = steps[at];
    word.querySelectorAll("[data-p]").forEach((e) => { e.classList.toggle("an", !seen(e.dataset.p)); e.classList.toggle("sang", part.includes(e.dataset.p)); });
    const mark = word.querySelector(".huyen");
    mark.classList.toggle("an", !seen("\u0300")); mark.classList.toggle("sang", part.includes("\u0300"));
    word.classList.toggle("lien", at >= 5);
    says.textContent = text;
    next.disabled = at === steps.length - 1;
  }
  next.addEventListener("click", () => { at = Math.min(at + 1, steps.length - 1); draw(); if (next.disabled) again.focus(); });
  again.addEventListener("click", () => { at = 0; draw(); });
  draw();
})();
