# Originality check: heart exam practice (Stage 2)

Date: 8 December 2026. Compared `questions-and-mark-scheme.md` with the text of the four files in `past-papers/`: 1F QP, 1F MS, 2F QP and 2F MS (June 2025), extracted with `pdftotext -layout`.

**Method:**
- Lower-case all text and split it into words.
- Find every run of 8 or more consecutive words that appears in both our file and any paper.
- Repeat at 6 words to catch near-misses.

The script is kept outside the repo; its rules are described here.

## Results, first run (draft): 12 runs of 8+ words

| Run | Verdict | Action |
|---|---|---|
| AQA Level 1 descriptor wording ("…are made. They are not logically linked." + "No relevant content") | Too close to AQA's generic level descriptor | All three level descriptors rewritten in my own words |
| "do not accept more than one line from a box on the left" (13 words, twice) | AQA marking instruction, word for word | Reworded: "a structure with two or more lines from it scores no mark" |
| "give your answer to the nearest whole number" | Standard rubric phrase | Kept |
| "Question … Answers Extra information Mark AO / Spec. Ref." (×7) | Mark scheme column headings (the format the brief asks for) | Kept |
| "4 2 2 2 4 2 2 3" | Coincidence of numbers in our summary table | Kept |

## Results, after fixes
- **8+ words:** 9 runs. All are column headings, the number run, or the "nearest whole number" rubric phrase.
- **6+ words:** the only other shared runs are parts of the column headings.
- **No content text is shared.**

## Contexts, datasets and diagram ideas (checked by reading)

| Our item | Closest past-paper item | Verdict |
|---|---|---|
| Q1 lettered heart section; tick-two deoxygenated vessels; lines to jobs | No heart diagram in 1F or 2F | Original |
| Q2 blood test table (counts against normal ranges) | 1F has a white blood cell micrograph with a magnification calculation, and complete-the-sentences on white cells and antitoxins | Different task and data; original |
| Q3 pacemaker photo; heart-monitor trace; heart rate from peaks | 1F has a line-matching item pairing cardiovascular diseases with treatments (its boxes are in a figure and were not extractable) | Different task (cell location, rate from a trace); flag for Alaa |
| Q4 vein valves, standing still, route to the lungs | 1F has a vessel table (widths and pressures), red blood cells in a vessel, and why arteries have thick walls | The draft 04.1 (vein wall versus artery wall) was close in idea to 1F's artery-wall item, so it was **replaced** with a capillary-function item |
| Q5 stent photo; blood flow table; rate and percentage increase; statins | 1F asks what narrows coronary arteries and why that is dangerous | Different questions (how a stent helps, rates, why statins); no percentage-change calculation in either paper; original |
| Q6 leaking valve; mechanical against biological valve, 6-mark evaluate | 2F has a 4-mark evaluation of kidney transplant against dialysis from bullet points | Same task type (evaluating two treatments from given information), different organ, treatments and information; flag for Alaa |
| Photos (stent, pacemaker) | Paper photos: cell and white cell micrographs, a stingray, rabbits | No overlap |
