document.documentElement.classList.add("js-ready");

for (const link of document.querySelectorAll('a[href$=".html"]')) {
  link.addEventListener("click", (event) => {
    const target = link.getAttribute("href");
    if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.startViewTransition) return;
    event.preventDefault();
    document.startViewTransition(() => {
      window.location.href = target;
    });
  });
}

const cards = document.querySelectorAll(".game-card");
for (const card of cards) {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * -10;
    card.style.transform = `translateY(-8px) rotateX(${y}deg) rotateY(${x}deg)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });
}
