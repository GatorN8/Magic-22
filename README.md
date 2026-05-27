# Magic HQ

Private magician planning app for iPad/Safari with automatic wishlist autofill.

## Why these files are flat

GitHub mobile/tablet upload can flatten folders. This build avoids that problem.
Upload every file in this folder to the top level of the repo. During Vercel build, `prepare-next.js` creates the required Next.js folders automatically:

- `pages/index.js`
- `pages/_app.js`
- `pages/api/product-info.js`
- `styles/globals.css`

## Files that should appear in GitHub top level

- `_app.js`
- `globals.css`
- `index.js`
- `package.json`
- `prepare-next.js`
- `product-info.js`
- `README.md`
- `supabase-setup.sql`

No manual `pages` folder is required.

## Vercel settings

Use normal Next.js deployment:

- Framework Preset: Next.js
- Install Command: npm install
- Build Command: npm run build
- Output Directory: leave blank

After deploy, test:

`https://YOUR-SITE.vercel.app/api/product-info`

It should say the endpoint is live.


## Latest update

- Larger typed writing pads for Notes, Lectures, Ideas, Scripts, Resources, and Set List notes.
- Larger Apple Pencil drawing area on saved Notes.
- Notes can be saved directly as Ideas or Lectures.

## Left-handed Apple Pencil update
Notes and lecture writing pads now sit lower and toward the right side on iPad portrait layouts, leaving more room on the left side for a left-handed palm rest.
