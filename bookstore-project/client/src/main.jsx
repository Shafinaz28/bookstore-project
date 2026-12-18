import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./app/store";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>
);

// Fade out the loading screen from index.html after the book has turned 2 pages (the app is ready by then).
const TURNS = 2;
const splash = document.getElementById("splash");
if (splash) {
  let done = false;
  const hide = () => {
    if (done) return;
    done = true;
    splash.classList.add("hide");
    setTimeout(() => splash.remove(), 500);
  };
  const page = splash.querySelector(".flip");
  const animated = page && getComputedStyle(page).animationName !== "none";
  if (animated) {
    let turns = 0;
    // Fires each time the turning page finishes a turn.
    page.addEventListener("animationiteration", () => ++turns >= TURNS && hide());
    setTimeout(hide, 1200 * TURNS + 1500); // backstop in case the browser skips the events
  } else {
    setTimeout(hide, 800); // reduced motion: no turning page, just a short pause
  }
}
