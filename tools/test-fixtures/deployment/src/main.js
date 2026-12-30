/** Mount the real showcase recovery policy in the small rollout consumer. */
import { mountVeloDom } from "velodom/vite";
import { recoverNavigation } from "../../../../examples/velodom-blog/src/navigation-recovery.js";

await mountVeloDom({ errorBoundary: recoverNavigation });
