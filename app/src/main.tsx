import React from "react";
import { createRoot } from "react-dom/client";
import "./styles/app.css";
import App from "./App";
import { installGlobalErrorTracking } from "./lib/track";

installGlobalErrorTracking();

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
