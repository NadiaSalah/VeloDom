# Independent backend contract

These optional examples implement the same `GET /api/products` JSON contract.
They are not part of the npm package and do not run inside VeloDom. Choose one
backend; keep its dependencies and secrets in that backend's deployment.

## FastAPI

Create a Python virtual environment, install `fastapi` and `uvicorn`, then run
`uvicorn main:app --host 127.0.0.1 --port 8000` from `fastapi/`.

## Laravel

In an existing Laravel application with API routing enabled, copy
`laravel/api.php` into `routes/api.php`. Run `php artisan serve --host=127.0.0.1
--port=8000`. Laravel normally supplies the `/api` prefix; verify your route
configuration with `php artisan route:list`.

## Connect the frontend

In the generated VeloDom project's `.env.local` set:

```dotenv
VITE_API_BASE_URL=/api
VELODOM_API_PROXY_TARGET=http://127.0.0.1:8000
```

Restart `npm run dev`. In an application helper:

```js
import { createHttpClient } from "velodom";

const api = createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL || "/api"
});
export const getProducts = ({ signal } = {}) => api.request("products", { signal });
```

These examples serve public read-only fixture data. For authenticated writes,
implement server-side validation, authorization, CSRF protection and session
policy first. Configure production routing separately; the Vite proxy is only
for development. If using another origin, configure CORS on the backend and
explicitly opt into credentials only when needed. Never expose secrets through
`VITE_*` variables.
