# Design improvements

RunitIn works as a practice site where people solve problems, create their own, and run code. The parts that will age worst are the judge and the way progress is stored. Those two shape almost every screen.

## Status

| Step | State |
| --- | --- |
| 1. Verdicts, compile once, timeouts, hide hidden tests | In progress |
| 2. Submission and draft collections, status on the problem list | Implemented, draft MongoDB integration test passed |
| 3. Cookie session only, logout that clears it | Not started |
| 4. Solve page: editor, run panel, submit panel, visible errors | Implemented, editor and language switching checked in browser |
| 5. Public problem list, header links, separate create/edit page | Implemented, guest catalog and detail views checked in an isolated browser preview |

## Progress notes

Drafts now use one record per user, problem and language. Submissions have their own history. Existing user progress is still read for compatibility. Legacy saved code has no recorded language and is loaded into the C++ buffer.

The solve page has a highlighted editor, separate run and submission panels, and language-specific drafts. Problem authors have separate create and edit routes, a basic Markdown preview, sample selection, difficulty, tags and starter code fields. Header links include My problems and Submissions. The problem list now supports title and tag search plus difficulty and progress filters. Guests can browse the catalog and read statements and examples. Signed-in users retain progress and the solve workspace.

The client production build and backend syntax checks passed. Draft controller, progress merge and problem filter tests pass. The signed-in landing page, problem list, search and language switching were checked in the browser. The draft and application controller integration tests passed on the Atlas test cluster. The guest catalog and detail components were checked in an isolated browser preview. Full signed-out navigation remains unverified.

## 1. Make judging a real pipeline

`backend/helpers/executeCpp.js`, `executePy.js`, and `executeJava.js` compile and run submitted code on the API process with `child_process.exec`. Each test case compiles again. There is no time limit, memory limit, cleanup, or queue. A slow or hostile program stalls the server that also serves login and problem lists.

Target shape:

- Compile once, then run that binary against every test.
- Return a verdict per case: compilation error, runtime error, time limit, wrong answer, accepted.
- Cap CPU time and output size, run each job in its own directory, and delete it when the request finishes.
- The README names Docker as the execution engine. The helpers run on the host. Move execution into a container when the host runner is stable.
- Put `/run` and `/judge` on a queue so one submission cannot block the rest of the API.

`judge` currently sends the server file path and every expected output back to the browser. Hidden tests stay hidden only if the response carries a summary: passed count, verdict, and the failing sample. Full expected output stays on the server.

`run` should answer with stdout, stderr, and a verdict. Execution failure is a verdict, with a 400 reserved for a bad request.

## 2. Split problems, drafts, and submissions

Progress lives inside `User.solvedProblems`: one code string, a letter status (`P` / `F` / `A`), and a pass count. Saving a draft and judging both write that same array, so a save and a submission overwrite each other. There is no history and no language on the saved code.

Three records fit this product:

| Record | Holds |
| --- | --- |
| Problem | title, statement, difficulty, tags, limits, public samples, hidden tests, starter code per language |
| Draft | latest code for one user, problem, and language |
| Submission | code, language, verdict, per-test result, time |

The problem list can then show Accepted or Attempted without loading every user's code. `Problem` today is title, description, and test cases, which is why the problems table is a single column.

Mark sample cases separately from hidden ones. `getUserProblems` and `updateProblem` return the full test-case list to the owner. The public list and detail endpoints keep stripping tests. Solvers see sample details after a submission. Hidden cases return a verdict only.

## 3. Make the API one contract

- Login sets an httpOnly cookie and also returns the JWT in the JSON body. The cookie is the session. Drop the token from the body.
- Logout in the header only clears `localStorage`. It never calls the logout route, so the cookie stays valid for 24 hours. Logout should clear the cookie.
- `AuthContext` trusts `localStorage`, while the API trusts the cookie. On load, call `checkAuth` and treat that response as the session.
- Set `email` unique on the user schema. Registration already checks it in code.
- Validate body and params in one place, and return `{ message }` on errors. Several handlers send the raw exception object to the client.
- Add a limit on `/run` and `/judge`. They are the expensive routes.
- `NODE_ENV=devlopment` in `backend/.env` is misspelled, so any check for `production` or `development` misses.

## 4. Rebuild the solve screen around the editor

`client/src/components/Problem.jsx` is one component: a plain textarea, custom input and output as two modes of the same box, and failures only in the console. Save uses `alert`. The judge button has no loading state. `react-syntax-highlighter` and Prism are dependencies and unused.

A solve page that matches how people use the app:

- Statement on the left, editor on the right, samples under the statement.
- A code editor with the selected language. Keep a draft per language so switching C++ to Python does not throw the other buffer away.
- Run uses the custom input and shows stdout, stderr, and a clear failure in that panel.
- Submit shows a verdict list. Accepted is a status in that list.
- Disable Run and Submit while a request is in flight, and show the server message when it fails.

The `w-1/2` plus `h-screen` layout stacks poorly on a phone. Stack statement, editor, and results below a medium breakpoint.

## 5. Tighten navigation and problem authoring

Browsing requires login (`RequireAuth` wraps `/problems`). A public problem list, with login required only to run or submit, matches the home page.

The header only links to Profile and Problems. My problems and Solved sit under the profile URL. Put Problems, My problems, and Submissions in the header.

Creating and editing a problem happens inside the list view, with no success or error message. Give create and edit their own route, with fields for samples, hidden tests, and a preview of the statement. Store the description as markdown so statements are readable.

The home page class `p-8bg-gradient-to-r` is missing a space, and the first screen does not match the rest of the app.

## Order of work

1. Verdicts, compile-once, timeouts, and stop returning hidden expected output.
2. Submission and draft collections, then show status on the problem list.
3. Cookie session only, and logout that clears it.
4. Solve page: editor, run panel, submit panel, visible errors.
5. Public problem list, header links, and a separate create/edit problem page.

Start with the judge pipeline and the submission model. The solve screen gets easier once those responses exist.

## Draft integration test

Run the controller integration test against a dedicated test MongoDB instance.
Add `TEST_MONGO_URI` to `backend/.env` alongside the existing `MONGO_URI`, or
set it in your shell. The shell value takes precedence.

```dotenv
TEST_MONGO_URI=mongodb+srv://USERNAME:PASSWORD@TEST_CLUSTER_HOST/
```

Replace the placeholders with the test cluster's connection string. Keep the
real `backend/.env` out of version control.

```bash
node --test backend/tests/drafts.integration.test.js
```

The test creates a randomly named test database and removes it afterward. It skips
when `TEST_MONGO_URI` is unset. Use a test instance with permission to create and
drop databases.

## Application controller integration test

The following test checks catalog examples, language-specific drafts, submission
history and progress together against a temporary MongoDB database. It uses the
same `TEST_MONGO_URI` setting as the draft integration test.

```bash
node --test backend/tests/application.integration.test.js
```
