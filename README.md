# CS9618 Study Desk

An independent revision workspace for **Cambridge International AS & A Level Computer Science (9618)**. Plan your study, practise under timed conditions, and review how to approach past-paper questions.

**[Open the public Study Desk](https://mais-pac.github.io/study-desk/)** · [Move your progress](#move-your-timed-practice-and-progress) · [Run locally](#run-locally) · [Hosting and privacy](#hosting-and-privacy)

## Study tools

| Tool | What it does |
| --- | --- |
| [Master Plan](https://mais-pac.github.io/study-desk/master-plan.html), [AS Roadmap](https://mais-pac.github.io/study-desk/study-plan.html), and [Calendar](https://mais-pac.github.io/study-desk/calendar-plan.html) | Use the milestones and topic checklists, then schedule your own sessions in a blank Monday-first monthly calendar. |
| [Topic Analysis](https://mais-pac.github.io/study-desk/analysis.html) | Explore historical topic patterns, mark distributions, and grade thresholds. These are not predictions. |
| [Past Papers](https://mais-pac.github.io/study-desk/past-papers.html), [Worked Solutions](https://mais-pac.github.io/study-desk/worked-solutions.html), and [Question Bank](https://mais-pac.github.io/study-desk/questions.html) | Open exact question-paper and mark-scheme PDFs under **Paper resources**, review independent walkthroughs, or select questions by topic. |
| [Coding Studio](https://mais-pac.github.io/study-desk/coding-studio.html) and [Logic Gate Lab](https://mais-pac.github.io/study-desk/logic-gates.html) | Practise SQL, assembly, Python, and pseudocode, or build and test a circuit. The [Pseudocode track](https://mais-pac.github.io/study-desk/coding-studio.html?track=pseudocode#your-turn) has 100 original exercises with separate drafts, tests, hints and solutions. The [AS Pseudocode Library](https://mais-pac.github.io/study-desk/coding-studio.html?track=pseudocode#library) explains the syntax with runnable examples. |
| [Revision notes](https://mais-pac.github.io/study-desk/notes.html) | Write and format personal notes, draw by hand, and attach files locally. The existing Paper 1 and Paper 2 study notes and revision checkmarks are still available. |
| [Timed Practice](https://mais-pac.github.io/study-desk/exams.html) and [Progress](https://mais-pac.github.io/study-desk/progress.html) | Open **Study Desk practice** or import the Teacher quizzes separately. Self-mark written answers and review attempt history. |

## Public and private editions

- **Public Study Desk:** A static, guest-only site with 85 built-in timed practice sets, including Studio sprints, chapter quizzes, mixed practice, and teacher-inspired practice mocks. It does not bundle the classroom assessments or provide student accounts. A private backup can add your own timed sets and progress to the browser you use.
- **Owner-only Cloudflare Study Desk:** For a single owner, use [Cloudflare Workers + Access](docs/cloudflare-owner-desk.md). Only your approved email can sign in; there is no student sign-up. Import the Teacher quizzes in your browser or store the definitions in private Workers KV so the sets appear automatically after sign-in. Answers, attempts and drafts stay in the browser.
- **Self-hosted Node edition:** A separate Node.js installation that you or a host operator must run. It has the Teacher quizzes and student sign-up/sign-in, and can sync question-bank statuses and built-in attempt summaries. It is not hosted at the GitHub Pages or Cloudflare Worker address.

## Move your timed practice and progress

1. In the **same browser and 8080 Study Desk preview where you practised**, open **Progress → Backup / restore → Export backup with timed sets**. Reload that preview if you still see the old backup dialog. This creates a private JSON file with your local attempts, answers, drafts, and timed sets.
2. In [Timed Practice → Teacher quizzes](https://mais-pac.github.io/study-desk/exams.html#teacher-quizzes), select **Import classroom sets → Import backup** and choose the file. If you’ve already imported quizzes, use **Copy timed sets and progress → Restore a backup** instead. The site reads the file locally, keeps existing records with the same IDs, and leaves the source unchanged.
3. **Teacher quizzes** lists the mock and all imported chapter quizzes together. Open, resume, or retake any set. Check **Progress → Attempt history** for imported results. A resumed draft keeps its original deadline.

A definitions-only Teacher quiz JSON can be imported directly with step 2; it does not contain your previous attempts or drafts. Keep any backup file private. This moves browser records; it does not migrate logins, server-only scores, or create cross-device sync on the public site.

Personal revision notes and their attachments are separate from the timed-practice backup. They are saved only in the browser where you write them; use **Export note** to download a formatted HTML copy and download attachments separately if you need to move them.

## Mark schemes

The [Mark Scheme Reader](docs/mark-scheme-reader.md) keeps independent walkthroughs separate from official marking. On the public site, select the matching PDF once per paper to open supported **Mark Scheme Answer** sections inline. The file is checked against the exact edition and processed on the device, not uploaded. The private installation can use a separately configured library of authorised PDFs.

## Run locally

Use **Node.js 22.13 or later** (see [the pinned version](.node-version)). To build and preview the public edition, run these commands from the repository root. The last command uses Python 3 to serve only the generated public files.

```sh
npm ci
npm run build:pages
python3 -m http.server 8090 --bind 127.0.0.1 --directory build/pages-desk
```

Open [http://127.0.0.1:8090](http://127.0.0.1:8090). This serves the public guest edition, not the private application. Run `npm run test:pages` to validate the public build and `npm run test:mark-schemes` to check the PDF reader. `public-desk/` contains the reviewed site inputs; `scripts/` contains the builders and tests. Edit the inputs rather than the generated `build/` files.

## Hosting and privacy

| Goal | Recommended setup |
| --- | --- |
| Publish the public edition on GitHub | Follow the [GitHub Pages release guide](docs/github-pages.md). Publish only `build/pages-desk/`, not the repository root. |
| Give the public edition a free Cloudflare address | Use [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/) with `npm run build:pages` as the build command and `build/pages-desk` as the output directory. The selected project name determines its `*.pages.dev` address, subject to availability. |
| Use a free Cloudflare address with an owner-only login | Use the [Access-gated Worker](docs/cloudflare-owner-desk.md). Reuse the Git-linked Worker or deploy a separate `study-desk` Worker. Verify guest access is denied before adding classroom material. |
| Use a domain you control | If you already own a domain, you can [attach a subdomain](https://developers.cloudflare.com/pages/configuration/custom-domains/) such as `study.example.com` without registering another domain. Registering a new domain normally has a renewal cost. |
| Open the full edition privately from another device | Use the separate Windows bundle with [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve), not Funnel. Enable Serve, launch `Start Study Desk.cmd` from the extracted bundle, and paste the assigned `*.ts.net` HTTPS address. Open that same address from a device connected to the tailnet. The Windows host must stay awake and running. No separate domain is needed. |

Repository visibility, automatic deployments, and visitor access are separate settings. If you use Cloudflare for the public edition, deploy only the reviewed static build from a reviewed branch. A Git connection does not make the website private or add student accounts. On GitHub Free, making the repository private unpublishes its GitHub Pages site; it does not secure a site deployed elsewhere. Cloudflare Pages preview protection does not protect the production `pages.dev` URL. An owner-only site also does not remove legacy files from public Git history.

## Attribution and licensing

CS9618 Study Desk is maintained by [mais-pac](https://github.com/mais-pac/study-desk) and is not affiliated with Cambridge International Education. See [Licensing & credits source](public-desk/pages/credits.html), the [existing MIT notice](LICENSE), and [the Creative Commons options](docs/licensing.md). There is no blanket CC license. Exam materials remain subject to their rights holders’ terms. Do not add official PDFs, private classroom resources, backups, or student data to a public build.
