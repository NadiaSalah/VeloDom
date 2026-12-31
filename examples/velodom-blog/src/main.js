import "./style.css";
import { mountVeloDom } from "velodom/vite";
import { recoverNavigation } from "./navigation-recovery.js";
import { installDeploymentLinks } from "./deployment-links.js";

installDeploymentLinks(import.meta.env.BASE_URL);
await mountVeloDom({
  router: { basePath: import.meta.env.BASE_URL },
  errorBoundary: recoverNavigation
});
