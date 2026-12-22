# Stanward: security personnel and manpower

Landing page for a fictional physical security company, by Compass Digital. Static HTML, CSS and JavaScript with no build step or dependencies.

Live: https://compass-security.vercel.app

## Run locally
Serve the folder with any static server, for example `npx serve .`

## Connecting the forms
Both forms validate in the browser and send nothing. After validation they say so, and offer to copy the details or open them in an email app. To go live:

1. In `script.js`, replace the result step in the form `submit` handler with a request to your form service, serverless function or CRM. Show success only after the server confirms.
2. Add server-side validation and spam protection.
3. Replace the placeholder contact details in `index.html` and the two addresses at the top of `script.js`. `.example` domains and 555-01xx numbers are reserved and reach nobody.
4. Update `privacy.html` and `terms.html` with reviewed policies.

See `DESIGN.md` for the visual system and `CREDITS.md` for photo sources.
