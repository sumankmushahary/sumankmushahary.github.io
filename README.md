# Website of Suman Kumar Mushahary

The pages in this top folder are the finished site, served by GitHub Pages. They are generated, so edit the files in `source/` instead.

| To change | Edit | Then |
|---|---|---|
| CV text | `source/content/home.html` | `node source/build.mjs` |
| Publications (each gets its own page and discussion) | `source/content/papers.json` | `node source/build.mjs` |
| Ideas and themes, images | `source/content/ideas.html`, `source/content/figures.json` | `node source/build.mjs` |
| Books | `source/content/books.json` | `node source/build.mjs` |
| Address, analytics, comments | `source/site.config.json` | `node source/build.mjs` |

Once the site is live, never change a paper's `page` (its address, such as `/paper10`) or `slug` (the name of its discussion).
A new paper takes the next free number: `paper12`, `conference4`, `chapter3`.

## Going live (the owner does steps 1, 2 and 4 in their own accounts)

**1. GitHub.** Sign up at github.com. The username becomes the address: `sumankmushahary.github.io`.
The repository is named exactly `sumankmushahary.github.io` and GitHub Pages publishes branch `main`, folder `/ (root)`.

**2. Comments.** At console.firebase.google.com, signed in as the owner:
1. Create a project on the free Spark plan. No payment card is needed.
2. Security → Authentication → Sign-in method → Google → enable and save.
3. Authentication → Settings → Authorized domains → add `sumankmushahary.github.io`.
4. Databases & Storage → Firestore → Create database → `asia-south1` (Mumbai) → Production mode → Create.
5. Firestore → Rules → replace everything with `source/firestore.rules` → Publish.
6. Project overview → Web icon → register an app → copy the `firebaseConfig` values.

These values are public identifiers, not passwords. Protection comes from `source/firestore.rules`.

**3. Settings.** In `source/site.config.json` set `siteUrl` to `https://sumankmushahary.github.io`, `firebase` to the values from step 2,
and `preview` to `false`. Run `node source/build.mjs`. This also adds the sitemap and Google Analytics.

**4. Google Search Console.** Add the address as a property, choose the HTML tag check, put the code in
`searchConsoleToken`, rebuild, upload, verify, then submit `sitemap.xml`.

## Moderating comments

Comments appear straight away. To remove one, sign in on the page it is on with the account in `ownerEmail`
(also in `source/firestore.rules`, in lower case) and press Delete. There are no email alerts for new comments.

To approve comments before they show: set `approveFirst` to `true` in `source/site.config.json`, run `node source/build.mjs`, upload,
and paste the updated `source/firestore.rules` into Firebase. The approval page is then `/moderate.html`.
Comments already posted stay visible.

## Adding Facebook sign-in later

Register an app at developers.facebook.com, enter its ID and secret in Firebase (Authentication → Sign-in method → Facebook),
then add `"facebook"` to `providers` and rebuild.
