import "./style.css";
import { mountVeloDom } from "velodom/vite";
import { recoverNavigation } from "./navigation-recovery.js";

await mountVeloDom({ errorBoundary: recoverNavigation });
