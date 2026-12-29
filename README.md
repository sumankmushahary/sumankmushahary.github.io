# Website of Suman Kumar Mushahary

The finished site is in `docs/`. GitHub Pages serves that folder. Everything else is the source.

| To change | Edit | Then |
|---|---|---|
| CV text | `content/home.html` | `node build.mjs` |
| Publications (each gets its own page and discussion) | `content/papers.json` | `node build.mjs` |
| Ideas and themes, images | `content/ideas.html`, `content/figures.json` | `node build.mjs` |
| Books | `content/books.json` | `node build.mjs` |
| Address, analytics, comments | `site.config.json` | `node build.mjs` |

Once the site is live, never change a paper's `page` (its address, such as `/paper10`) or `slug` (the name of its discussion).
A new paper takes the next free number: `paper12`, `conference4`, `chapter3`.

## Going live (the owner does steps 1, 2 and 4 in their own accounts)

**1. GitHub.** Sign up at github.com. The username becomes the address: `sumankmushahary.github.io`.
Create a public repository named exactly `sumankmushahary.github.io` and upload this folder.
Then Settings → Pages → Deploy from a branch → `main`, folder `/docs`.

**2. Comments.** At console.firebase.google.com, signed in as the owner:
1. Create a project on the free Spark plan. No payment card is needed.
2. Security → Authentication → Sign-in method → Google → enable and save.
3. Authentication → Settings → Authorized domains → add `sumankmushahary.github.io`.
4. Databases & Storage → Firestore → Create database → `asia-south1` (Mumbai) → Production mode → Create.
5. Firestore → Rules → replace everything with `firestore.rules` → Publish.
6. Project overview → Web icon → register an app → copy the `firebaseConfig` values.

These values are public identifiers, not passwords. Protection comes from `firestore.rules`.

**3. Settings.** In `site.config.json` set `siteUrl` to `https://sumankmushahary.github.io`, `firebase` to the values from step 2,
and `preview` to `false`. Run `node build.mjs`. This also adds the sitemap and Google Analytics.

**4. Google Search Console.** Add the address as a property, choose the HTML tag check, put the code in
`searchConsoleToken`, rebuild, upload, verify, then submit `sitemap.xml`.

## Moderating comments

Comments appear straight away. To remove one, sign in on the page it is on with the account in `ownerEmail`
(also in `firestore.rules`, in lower case) and press Delete. There are no email alerts for new comments.

To approve comments before they show: set `approveFirst` to `true` in `site.config.json`, run `node build.mjs`, upload,
and paste the updated `firestore.rules` into Firebase. The approval page is then `/moderate.html`.
Comments already posted stay visible.

## Adding Facebook sign-in later

Register an app at developers.facebook.com, enter its ID and secret in Firebase (Authentication → Sign-in method → Facebook),
then add `"facebook"` to `providers` and rebuild.
