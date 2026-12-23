import React from "react";
import ReactDOM from "react-dom/client";
import App, { HydrationGate } from "./App";
import "./theme/documentFonts.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
	<React.StrictMode>
		<HydrationGate>
			<App />
		</HydrationGate>
	</React.StrictMode>,
);
