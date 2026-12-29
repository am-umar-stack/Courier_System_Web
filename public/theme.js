// Loaded before first paint so the page never flashes the wrong theme.
try {
  const saved = localStorage.getItem("amu-theme");
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
} catch {
  // Storage can be blocked. The light theme still works.
}
