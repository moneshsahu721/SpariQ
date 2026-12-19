# Run SpareSetu

Start Docker Desktop or Docker Engine with Compose. From the project directory, run one command to install dependencies inside Docker, build the website and start it in the background.

```sh
docker compose up --build --wait
```

Open [the dashboard](http://localhost:10000/) or [the health check](http://localhost:10000/healthz). Run the same command again after changing the code. Set `PORT` in your shell to change the local host port if 10000 is busy.

- View logs with `docker compose logs -f web`.
- Stop the site with `docker compose down`.
- With Node.js 24, Chrome and the development dependencies installed, run `npm run check:workspaces -- http://127.0.0.1:10000` to test the running container.

## Deploy on Render

**Existing Node web service.** In Settings, use these values and deploy the latest commit on the connected branch.

| Setting | Value |
| --- | --- |
| Build Command | `npm ci --include=dev && npm run build:web` |
| Start Command | `npm start` |
| Health Check Path | `/healthz` |

The server binds to `0.0.0.0` and reads Render’s `PORT` at startup, defaulting to 10000. A successful deploy logs `SpareSetu listening on 0.0.0.0:<port>` and returns `ok` at `/healthz`. If the previous start command is still `npm run dev`, the Render-specific fallback builds missing web assets and starts the same production server. Local development continues to use Vite on the loopback interface.

**Docker web service.** For a new deployment, select the repository under **New → Blueprint** to use `render.yaml`. Alternatively choose **New → Web Service**, select Docker and use `./Dockerfile`. Leave Docker Command empty to use the image’s startup command. Set the health check to `/healthz`. See [Render port binding](https://render.com/docs/web-services#port-binding) and [Docker on Render](https://render.com/docs/docker).

## Build outputs

`npm run build:web` produces `dist/` with the offline service worker. `npm run build` also generates the portable `SpareSetu.html`. The runtime image contains the web build and its Node server. Demo records still live in each browser. Deploying a shared URL does not synchronize inventory or create real accounts.
