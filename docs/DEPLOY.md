# Putting Gourmet Gatherings online

Three things to do once, in this order. After that, every push to `main` redeploys by itself.

## 1. Google sign-in (Google Cloud console)
1. Open **APIs & Services → Credentials** and click the OAuth client the other apps use.
2. Under **Authorised JavaScript origins**, add `https://gourmet.mufasa.tv`. Save.
3. Copy the **Client ID** (it ends in `.apps.googleusercontent.com`). No secret is needed.

Friends do not need to be added in Google if the consent screen is published. If it is still in "Testing", add each
friend's Gmail under **OAuth consent screen → Test users**, or publish it.

## 2. The stack (Portainer on Unraid)
1. If the shared network does not exist on this machine yet, create it once: **Networks → Add network**, name
   `mufasa-apps`, driver `bridge`. (The stack will not start without it.)
2. **Stacks → Add stack → Repository**. Repository URL `https://github.com/wmayes1/gourmet-gatherings`, reference
   `refs/heads/main`, compose path `docker-compose.yml`. The repo is private, so turn on authentication and use a
   GitHub access token that can read it.
3. Turn on **GitOps updates** (polling, every 5 minutes) so a push to `main` redeploys.
4. Under **Environment variables** add:
   - `GOOGLE_CLIENT_ID` = the client ID from step 1
   - `HOST_EMAILS` = your Gmail address (add others who may host, comma separated)
   - `DATA_PATH` only if you do not want `/mnt/user/appdata/gourmet-gatherings`
5. **Deploy the stack.** The first build takes a few minutes. The container should show "healthy".

The database is one file, `gourmet.db`, in the data folder, with a daily copy in `backups/` (30 kept).

## 3. The address (Nginx Proxy Manager)
1. **Hosts → Proxy Hosts → Add Proxy Host.**
2. Domain `gourmet.mufasa.tv`. Scheme `http`. Forward to the Unraid machine's IP, port `18795`.
   (If Nginx Proxy Manager runs on the same machine and is on the `mufasa-apps` network, use hostname
   `gourmet-gatherings` and port `8787` instead.)
3. Turn on **Block Common Exploits** and **Websockets Support**.
4. **SSL** tab: request a certificate, turn on **Force SSL**.
5. The game waits on the server for up to 25 seconds for the next move. NPM's default timeout is longer than that, so
   nothing needs changing.

## Card art (for the game, the print tool and Figma)
Card pictures are served to anyone at `https://gourmet.mufasa.tv/art/<deck>/<file>`, with no sign-in, so Figma can read
them. Drop finished pictures into the data folder on the Unraid machine; they show up at once, no redeploy:

- `/mnt/user/appdata/gourmet-gatherings/art/recipes/` (also `guests/`, `chefs/`, `themes/`; made on first start)
- Name each file after the dish, lower case with dashes: `japanese-lager.png`. The card number in front is fine too:
  `R001-japanese-lager.png` answers to the same address. The exact names are in the `art` column of `print/data/recipes.csv`.
- PNG, square, with a transparent background (Figma shows the file as it is; it does not remove a white background).

The Google Sheet's `image` column already points at these addresses.

## Check it
1. Open `https://gourmet.mufasa.tv` and sign in with Google.
2. **Players → Invite a friend** for each Gmail address. Nothing is emailed; send them the link yourself.
3. **Tables → Open table**, take a seat, add a practice bot, **Start the evening** to try it alone.

## Running it on your Mac instead
```
export PATH=/opt/homebrew/opt/node@24/bin:$PATH
npm --prefix web install && npm run build
npm run dev          # http://localhost:8787, sign in by typing any email (local testing only)
```
