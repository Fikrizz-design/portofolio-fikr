import "@/lib/logger";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { Toaster } from "sonner";
import "./index.css";
import "./styles/pages.css";
import "./styles/workspace.css";
import "./styles/about.css";
import { TRPCProvider } from "@/providers/trpc";
import { ResearchProvider } from "@/context/ResearchContext";
import App from "./App.tsx";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <TRPCProvider>
        <ResearchProvider>
          <App />
          <Toaster position="bottom-right" closeButton />
        </ResearchProvider>
      </TRPCProvider>
    </BrowserRouter>
  </StrictMode>,
);
