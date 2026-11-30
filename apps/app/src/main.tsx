import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/source-serif-4";
import "./styles.css";

import { applyPreferences, readStoredPreferences } from "@veritas/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";

// Aplicar tema y tamaño de texto antes del primer render para evitar destellos.
applyPreferences(readStoredPreferences());

const root = document.getElementById("root");
if (!root) throw new Error("No se encontró el elemento raíz.");

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
