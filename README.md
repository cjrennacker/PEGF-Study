# Digital Justice and NCAII Remediation (Photobook study)

A mobile-first social app with a built-in AI Studio, wrapped in a survey flow. NCAII stands for non-consensual AI-generated intimate imagery. Flow: consent with a typed birth year (under 18 is screened out), pretest, generative AI overview, name and photo step, Photobook as "Alex", a recall check about what the platform did, survey questions (each page has Back and Next, and unanswered questions trigger a popup but never block), debrief, protection module, optional Case Lab simulation, completion.

## Files
- `index.html`  the whole study in one file (host on GitHub Pages or any static host)
- `apps-script/Code.gs`  the Google Sheet backend
- `photos/`  optional real photos (see below)
- `src/` and `build.py`  source files. Run `python3 build.py` to rebuild `index.html`.

## Set up a new Sheet (10 minutes)
1. Create a new Google Sheet. Name it "Photobook study data".
2. Extensions > Apps Script. Replace the code with `apps-script/Code.gs`.
3. Change `TOKEN` to a new random string. Save.
4. Run `setup` once from the editor and approve the permissions.
5. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the `/exec` URL.
6. In `index.html`, find `CONFIG` and set `ENDPOINT` to that URL and `TOKEN` to the same string. (Or set them in `src/data.js` and rebuild.)
7. Open the page in a private window and finish a test run. You should see rows in `Participants`, `Events`, and (if you open the Case Lab) `Sandbox`.
   This version adds a `Sandbox` tab and many columns. Use a NEW Sheet and a NEW deployment for real data collection, so test rows stay out of it.
8. If you edit `Code.gs` later: Deploy > Manage deployments > Edit > Version: New version.

The page keeps working if the endpoint is slow. Condition assignment falls back to client-side random and the row records `assign_source`.

## Conditions
2 reporting menus (status quo, direct) x 2 violations (A2 fabricated scene, A3 commercial ad) x 4 platform responses (B1 to B4) = 16 cells. The server assigns the least-filled cell. Preview a cell with `?cell=direct.A2.B4` (preview mode only). Prolific parameters `PROLIFIC_PID`, `SESSION_ID` and `STUDY_ID` are read from the URL.

The status quo menu mirrors what the policy review found on real platforms (copyright, private information, harassment, nudity, and so on). The direct menu adds one option, "My likeness was used without my permission". Its position is random (`DIRECT_POSITION`). The Community Guidelines text is identical in both arms and never names the direct option.

## Skip logic
Next always works. If questions are blank, a popup says how many. "Answer the Questions" (or the X) returns to the page and marks the blank questions in red until Next is pressed again. A red mark clears when that question is answered. "Continue Without Answering" moves on. The Sheet records `skipped_questions`, `skip_prompts`, and `skipped_by_screen`.

## Recall check
After the report outcome and after the post disappears, participants say what Photobook did (removed, suspended, saved a copy, no action, still waiting, never heard back, unsure). The Sheet stores the truth for their condition next to their answer (`recall_truth`, `recall_response`, `recall_exact`, `recall_hits_of_3`). This replaces the second comprehension item from Appendix D.

## In-app tracking
Every click (what was tapped, where, scroll position), every view visited in order (`app_path`), deepest scroll, time to first open of the target post, whether the participant reported the correct post (`task_complete`, `reported_correct_post`), whether their first report attempt was on the target, wrong posts opened and reported, and how they found the target (`found_via`). Messages: reports and blocks are counted. The Remix button is counted.

## Case Lab (optional simulation)
Four cases (cartoon, new backdrop, fake scene, ad). Participants choose who made the image, write a backstory, set the image, set Alex's account settings and the perpetrator's behavior, choose the platform response and help for Alex, then run it. The result shows meters, a timeline, stars, and "why" cards. The meters come from simple rules in `src/60_sandbox.js` (our assumptions, labeled as such). The "Real data" cards use numbers from the earlier survey in `src/data_sb.js` (N = 166, perceptions about hypothetical scenarios, not outcomes). Every run and every finished case writes a row to `Sandbox` (levers, outputs, time, order of changes). Backstory text is stored (400 characters at most), so treat it as participant data.
Before using it, confirm with your institutional review board that the optional activity, its time, and the free-text field are covered, and decide whether it affects payment.

## Scenes and the participant's image
The target post is a "selfie at the venue". The participant's own photo is cut out on their device with a small segmentation model (`vendor/selfie/`, MediaPipe Selfie Segmentation, Apache 2.0) and placed into one pre-made, AI-generated background scene. Nothing is uploaded. If the model fails, an oval mask is used. If scenes are missing, the older procedural look is used.
- `photos/scenes/` holds 10 scenes per violation type. `photos/scenes.json` lists them: A2 (fabricated scene) uses beach and festival, A3 (ad) uses cafe and living room.
- One scene is chosen per participant from their ID. The data records `scene_id` and `cutout_method`, so you can test whether scene mattered.
- Serve the whole folder over http. The model loads from `vendor/selfie/` (about 12 MB), so a host that allows large static files is needed. GitHub Pages is fine.
- Report in methods that the scenes were AI-generated (Gemini) and that the composite is made locally. Record the generator terms of use.
- `node test/check_photos.js` fails if any photo or scene is missing from its list. `test/face_test.jpg`, `test/scene_test.js` output and `test/scenes_out/` must never be published.

## Photos
The feed uses two embedded CC0 photos plus generated scene-style placeholders. No image generator is available in the build, so for realism add licensed, CC0 or your own photos through `photos/feed.json` (below). Participant photos never leave the device.

## Adding photos by file
The feed ships with generated placeholder images. For realism, drop licensed or CC0 photos into `photos/` and add `photos/feed.json`:
```
{"standin":"standin.jpg",
 "feed":[{"file":"market.jpg","handle":"marisol.eats","name":"Marisol V","text":"Sunday market haul. #farmersmarket","likes":128,"comments":9,"ratio":1.25}]}
```
Use invented handles and captions, and photos you have the right to use (your own, CC0, or licensed). Do not scrape Instagram or use photos of identifiable people you do not have permission to show. The stand-in portrait should be a licensed or generated face.

## What is recorded
Per participant: condition, device, timings (notice to report, report open to first option = `decision_ms`, report total, task total), option order and position, first and final option, switches, back taps, Community Guidelines opens and dwell time, hide and block counts, gave-up flag, pretest, comprehension checks, outcome measures, open-ended text, process items, manipulation check, demographics, protection-module toggles, time per screen, and time in a hidden tab. Per event: timestamped clicks. Free text is guarded against spreadsheet formula injection. Report form text is stored as "[given]" only. Participant photos and the altered image never leave the device and no image data is sent.

## Checks before launch
- Replace the placeholder consent and debrief text with IRB-approved language.
- Verify every resource and law statement in the debrief and protection module (`CONFIG.LAST_REVIEWED`).
- The Sheet holds Prolific IDs, gender and orientation. Use an IRB-approved, access-limited location.
- The token is visible in page source. It filters spam, it is not security.
- Confirm every consent paragraph with your institutional review board. Items to check: department wording, study length, compensation, confidential versus anonymous, the data-sharing sentence (omitted), the recording paragraph (removed), "By checking the box below" wording, and the statement about foreseeable risks versus the content warning.
- Participants who select "I have personally had my likeness used..." are screened out (`CONFIG.SCREEN_OUT_VICTIMIZATION`). In the earlier survey about 1 in 6 people reported this, so expect to lose that share.
- Change `TOKEN` in both `Code.gs` and `index.html` (`change-me` is a placeholder).
- Do not publish the `test/` folder. It contains a local test image.

## Opening the study from a file (no web server)

A browser will not let a double-clicked `index.html` read the `photos/` folder, so it shows drawn placeholders. Two fixes:

- Open `photobook_offline.html`. It has the feed photos, the scenes and the cutout model built in (about 21 MB), so everything works from a double-click.
- Or host the folder (GitHub Pages) and open `index.html` from the web address.

`python3 build.py` writes both files. Use the hosted `index.html` for real data collection.
