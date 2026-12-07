# ryangrunwald.com

Source for [www.ryangrunwald.com](https://www.ryangrunwald.com), Ryan Grunwald's personal website. It's a static site deployed on Vercel.

## What's here

- `index.html`: the home page (plain HTML and CSS, no build step).
- `vercel.json`: routing. `/points` is forwarded to GW, which lives in its own repository and Vercel project and is served from `grooneys-wallet.vercel.app`.
- `.well-known/appspecific/com.tesla.3p.public-key.pem`: public key for a Tesla third-party app integration. It must stay at this exact path.

## Working on it

Push a branch or open a pull request and Vercel builds a private preview URL for it. Merging into `main` deploys to production.

To view it locally, open `index.html` in a browser, or run `npx serve .` from this folder. (The `/points` route only works on Vercel.)
