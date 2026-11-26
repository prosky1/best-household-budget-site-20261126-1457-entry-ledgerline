// Hash router: maps #/… routes to views, keeps the nav's current-page
// marker honest, and moves focus to the page heading on navigation so
// keyboard and screen-reader users land in the right place.

const ROUTES = {
  "": "dashboard",
  "/": "dashboard",
  "/transactions": "transactions",
  "/budgets": "budgets",
  "/reports": "reports",
  "/goals": "goals",
  "/bills": "bills",
};

export function currentRoute() {
  const hash = window.location.hash.replace(/^#/, "");
  return ROUTES[hash] || "dashboard";
}

export function markNav(routeName) {
  document.querySelectorAll(".main-nav a[data-route]").forEach((link) => {
    if (link.getAttribute("data-route") === routeName) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

export function startRouter(render) {
  const draw = () => {
    const routeName = currentRoute();
    markNav(routeName);
    render(routeName);
    const main = document.getElementById("page");
    if (main) main.focus({ preventScroll: false });
    window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", draw);
  draw();
}
