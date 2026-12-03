# Prompt log

Append each prompt used to change this app or the incident-digest bot. Newest entry first. Include the date and the prompt text.

## 2026-12-03

now push all the prompts from today across all chats into the prompt log

## 2026-12-02

What does the sae this run feature do

push these chnages to the vercel app

when you write the optimization prompt, write one prompt that does everything instead of doing steps

push these changes to the vercel site so that it doesn't need the start and end fields

remove this dates part, just get it from the csv

push it to the vercel site

change the choose file thing so that i can drag and drop my file from after i download it

Project 3: Capstone 2
CMU 15-114: Effective Coding with AI

← Back to Course
Overview
Requirements
Instructions
Reflection
Tips
Due Date: Wed. 12/2 at 11:59 PM
Time Estimate: about 8 hours (spread over ~1.5 weeks)
Deliverables: Source code on GitHub (including README.md + prompt log + reflection + tests) + working demo + short video + portfolio entry + Google form response + in-person oral exam
⚠️ How this project is graded: Checking off the handin requirements below is the bare minimum, not the goal. What we are primarily grading is whether those deliverables demonstrate a thoughtful and deliberate design approach, with real evidence of human-driven iteration and ownership rather than a single pass of accepted AI output. Even an amazing single-prompt output may fail because it shows AI's strengths, not yours. Push for more, have ideas, make decisions, and be deliberate. Give us something deep.

We are also assessing how far you've come. Your prompt log, your reflection, and your oral exam should show noticeably more sophisticated AI use than you were capable of at the start of the semester.
Assignment Overview
Goal: Simply put, make something extremely cool that demonstrates your technical skills and design sensibilities, while using AI effectively as part of your process. This project should be portfolio-ready, and an asset that you will be eager to show off in the future. The format is very open-ended, but we will be looking for attention to detail, thoughtful use of AI, clear documentation of your process, and demonstrable learning since the start of the semester.

Timeline: About a week and a half, and we do not expect you to work over Thanksgiving break. That leaves roughly a week of real working time, so scope this one carefully. We very strongly recommend that you start before break. Expect to spend about 8 hours of focused work. There is no checkpoint, so your only deadline is the final submission on Wed. 12/2.

Why This Matters: Like Projects 1 and 2, this project is meant to open doors for you. This assignment asks you to combine your technical skills with responsible and strategic AI usage to produce a project you can show in interviews and on your portfolio. It's also very open-ended, which is actually part of the challenge. What will you create in a mostly-unconstrained space? It could be a web app, a phone app, something that only runs locally, or something else entirely as long as it demonstrates your mastery of Effective Coding with AI.

Note: As with the Project 2 presentations, there will be an oral exam after you submit, with more attention on the code itself, where we will expect you to understand and be able to explain what each part of the code is responsible for. Once again, you'll also need to write or substantially modify at least some of your code, so be careful not to just vibe-code until it's too complicated for you to grasp. As you work, ask yourself this: Would you be comfortable discussing this project in an in-person technical job interview, without notes? If not, begin investing effort in understanding the code the AI has written for you, or focus on simplifying the project until you feel you understand and can discuss it.

Requirements & Grading
What You Must Submit
Source code on GitHub: A public repository (or a clearly named folder inside your GitHub Pages portfolio repo) containing your project code and documentation, including these required files in the project root or folder:
README.md - must be named README.md and located at the repository root (or inside the project folder if you placed the project in your portfolio repo). The README should explain: what the project does, how to use it, which features you are most proud of, how to run it locally, and how secrets (if any) are handled. (Note that even if you deploy in github pages, this should be a new README for just this project.) Write this yourself, and briefly summarize how you used AI on this project, with citations for anything that produced a substantial portion of the code. Any AI-generated documentation goes at the bottom, under a heading that labels it as such.
Prompt log - titled prompt_log.txt or prompt_log.md, and located in the same folder as your README. It must list which AI model(s)/tools you used, document the development process from start to finish (including which parts of the code were written or substantially modified by you), and include important, non-trivial prompts verbatim rather than AI-written summaries of them. As a whole, this file and your commit history should make it obvious that you invested about 8 hours of work. As in Project 2, also note which tool you used for which job.
Reflection - titled REFLECTION.txt or REFLECTION.md or REFLECTION.pdf, and located in the same folder as your README. See the Reflection section below for details. Your README, prompt log, and reflection are three separate documents sitting side by side; don't merge them into one.
Tests and CI - a small test suite covering the core logic of your project (three to five meaningful tests is plenty), plus a GitHub Actions workflow like the one you built in HW9 so that the suite runs on every push. We will look for a passing run on your most recent commit. If your stack makes this genuinely awkward, talk to Mike early rather than skipping it.
A working demo we can see: If your project is a web app, it must be deployed and publicly reachable at a URL. If it is a phone app, or something that only makes sense running locally, it just needs to run on real hardware, and your README needs to explain how to get it running. Either way, we have to be able to see the thing work.
Portfolio link: The project must be linked from the "Projects" section of your deployed portfolio website (i.e. Project 1).
Short demo video: A short screen-recorded video that shows how the app works and explains the main technical choices; upload to YouTube/Drive and include the link in the Google form, and make sure we can view it by testing your link in an incognito window. Put a little love into this one! Give it some sound, make it something that will get people excited!
Note: Show your project running where it is meant to be run! In other words, if you create a webapp, your video should show it running in a deployed state, non-locally. If you create a phone app, your video should show it running on an actual phone. If you create something meant to run on a potato, you're going to have to show us that potato.
Google form: Fill out the project submission form with your repository URL and video link.
Final presentation / oral exam: These will happen after the submission deadline, most likely on Thursday 12/3 and Friday 12/4, with a few slots on Saturday 12/5 if we need them. Plan to still be available then. Details to follow, but these will be similar to what we did for Project 2. These must be done in-person.
Privacy & Security: Do not commit API keys, credentials, or secrets to GitHub. Store secrets as environment variables or use Render/Vercel secret management. Committing secrets may result in a large deduction. See the key-handling guidance in HW3 if you need a refresher.

Grading
Full credit requires a working, well-documented, and thoughtfully designed project. Re-read the red box at the top of this page: the requirements below are the bare minimum, and what we weight most heavily is deliberate design, human-driven iteration, and ownership. Beyond that, special emphasis will be placed on:

Clear README and comprehensive prompt log, thoughtful reflection
Evidence of meaningful learning, and that you engaged with the code yourself. However the code was first authored, we want to see substantial parts that you wrote or meaningfully modified. A project that stays a black box you can't explain will not receive full credit.
Evidence of about 8 hours of work specifically for Project 3 (i.e. we should see your project take shape over several github commits throughout the project period)
Robust and thoughtfully designed and tested user interface, and attention to detail in the user experience (it should be engaging and richly interactive with no common bugs)
Correct, secure handling of any relevant secrets and APIs
A meaningful test suite with CI passing on your final commit
Growth since the start of the semester, shown through the sophistication of your AI use in your prompt log, reflection, and oral exam
We expect about 8 hours of *new* work for this project, and it should be a new project, rather than an improved version of something you already submitted. This will also be the easiest path to a high grade, since everything you do will be eligible for credit. If you feel like you *must* have an exception, you should talk to Mike immediately.

Detailed Instructions
Decide on a creative idea. Pick a project that excites you and can be completed in about 8 hours. This must be a new project, not an improved version of something you submitted earlier. Focus on something that will be useful or impressive on your portfolio. The safest ideas will be those that you can get working relatively quickly, but which have many features that you can add and improve once the core is working.
First focus on substance over polish: Demonstrate clear functionality and learning. UI polish will help your grade, but the graders will first evaluate for functionality and technical implementation.
Build the core app. You may use any stack (i.e. any combination of technologies) that meets the project requirements, but make sure your project includes at least two of the following:
Frontend-backend communication (e.g., fetch + API endpoint)
Thoughtful third-party API usage with secure keys
Use of a database
Use of Expo and/or React Native (see HW10) or something else that allows it to run on a physical phone
Substantial data analysis or visualization
Exceptionally rich interactivity through a technology we haven't explored yet, like WebGL
Use of a computer vision or ML module/algorithm
(If these features really don't fit your idea, talk to Mike ASAP in case we can work something out.)
Also include at least one substantial part of the code that you wrote or meaningfully modified yourself so you can explain it in person or on video.
Document thoroughly and document as you build (rather than just at the end). Add a clear README.md and a detailed prompt log (prompt_log.txt or similar) that shows your workflow and AI usage. Include your SPEC.md and REVIEW.md if you use an agentic process like the one in HW10.
Commit and push changes regularly. We will expect to see several commits made to your repository over the project period, since this will be evidence for sustained effort. We recommend pushing your changes whenever you are done working each day. (This also prevents you from losing your progress if your computer breaks at the deadline, which will happen to at least one or two of you. And if for some reason you aren't able to submit the form on time, we could in theory still find and grade your existing work, which is good for you and good for us.)
Test end-to-end. Make sure the deployed frontend talks to any backend services (if applicable). Make sure that error states are handled gracefully (i.e. try not to crash due to unexpected user behavior, and provide sensible error messages for issues that cannot be avoided, like a backend server outage). We strongly recommend testing any backends locally first, in order to speed up the debugging process. Write your test suite as you go rather than bolting it on at the end, and confirm CI is green before you submit.
Write your reflection. See below for more details, and include it in your repository.
Push to GitHub (& deploy if relevant). Deploy the app (in whatever form makes sense for your project) and verify any links work. If creating a phone app, make sure it runs on your phone and ideally someone else's phone too.
Record a short demo video. Show the app running (in its deployed location, not just locally unless it only makes sense to do so) and briefly explain the architecture and the portion of code you implemented yourself.
Complete the Google form. Submit your repository URL and video link before the deadline.
Reflection
In your reflection file, answer the following. Be honest and specific; there are no wrong answers here, but you must write this yourself, without AI. That also means you shouldn't "have AI outline it and then write it" or "write it and then have AI edit / clean it up." Just give us human thoughts here... please. (Approx. 250-750 words total.)

Describe your process. At a high level, how did you go about creating this project?
What AI tools and strategies did you use? What models did you choose, and were you using them in a browser chat, in something like Cursor, in the command line, etc? Did you use an agentic process like in HW10, or something else?
Why did you make the choices above?
Where did AI get it wrong? Describe at least one time a tool was confidently incorrect, proposed something that couldn't work, or introduced a bug it then couldn't find, and what you did about it. Or, at the very least, tell us about something it did that you disagreed with and changed. These observations are what we use to build the class's shared best practices, so be specific.
What changed from your pre-113 approach? Compare your approach to how you might have approached the project before 15-113. What has changed, if anything? Do you feel more or less well-equipped to create projects like this within a reasonable time frame?
What might you do with this project with more time?
Tips (Mostly repeated from Project 2)
Having trouble coming up with an idea? Talk to an actual human! Maybe even our TAs! Compared to AI, they'll be able to give you a better sense for what might be feasible and what you might want to consider.
Start with a clear MVP (Minimum Viable Product): Implement one core feature well, test it, then add extras as allowed by time.
Test locally first: Run and debug your app locally before deploying. Use curl or browser devtools to validate requests and responses. See the Testing Locally section of HW4 for concrete steps.
Store secrets safely: Use environment variables or Render/Vercel secret management; do not commit keys to GitHub.
Handle errors gracefully: Return helpful error messages from the backend and show friendly messages in the UI.
Document everything: The README + prompt log are part of the grade. Be explicit about what you built and how AI helped.
Write a thoughtful reflection: This is a large part of how we will gauge if you have pushed yourself to be creative and if you have learned new skills.
Be prepared to explain: You should be ready to verbally explain the architecture, and especially the parts of the code you wrote or modified using your own technical skills.
Note: Start early and back up your work! We aren't willing to extend this deadline (except perhaps in a very rare and serious emergency, under the guidance of your advisor) so you should try to get done early. Extensions on this project for typical reasons (illnesses, broken computers, etc) are very unlikely.

Questions? Ask on Ed, attend office hours, or email the instructor. Consult the course AI usage and collaboration policies on the course homepage.
CMU 15-114: Effective Coding with AI | Fall 2026

Carnegie Mellon University | School of Computer Science 

does the current github repo and project satisfy everything here

For your GrokBot Dashboard, the easiest edit I’d make yourself is to reorder the token usage columns in the saved-run comparison table. Put new input and output next to each other, followed by cache reads and cache writes. Search your code for the visible column labels, then move the headers and their corresponding values together. Open two saved runs to check that each number still appears under the right heading.

I can see what the project does from our earlier discussion, but I can’t tell which parts you personally wrote or edited. If you already made a comparable edit yourself, use that. Otherwise, once you make the table change, you can submit:
I edited the saved-run comparison table myself. I moved the new input and output token counts next to each other so they’re easier to compare. I updated both the column headers and the cells that display the values, then checked the result with two saved runs.

make this change so that i can write that i did htis

now push this to my portfolio website
https://a-gupta123.vercel.app/

push this now to the vercel site so it also works there

So can it reach openai now, like is it using ai to analyze all the inputs?

Which of the following features from the assignment writeup does your project include? (ideally 2+)
*
Frontend-backend communication (e.g., fetch + API endpoint)
Thoughtful third-party API usage with secure keys
Use of a database
Use of Expo and/or React Native or something else that allows it to run on a physical phone
Substantial data analysis or visualization
Exceptionally rich interactivity through a technology we haven't explored yet, like WebGL
Use of a computer vision or ML module/algorithm

doesn't this project have frontend backend communication and thoughtufil api usage and substancial data anlyssis

push this to the vercel page

ok i put it there, try making the open ai thing work now that it has the api key

no i don't want to put it on the site, show me a secure env or somewher i can put it

i ahve the api key, where should i put it

so does the openai key work?

why did it crash

give a link to the to how to get tot he usage csv and make it more clear how to get that usage csv from cursor

push it to vercel

put a clear and concise instruction section at the top of the page to instruct users on how to use the site

commit it to the github and push it to the vercel site

I want to use the openai api to analyze the data with ai so that it can provide a prompt that actually addresses inefficiencies in useage in the workflow

Wait tell me if the app currently follow this workflow:

Feed the app the grokbot run trace after putting the prompt into grokbot, then also feed the usage csv from the cursor account -> then the app analyzes all this data and works with it to find places where the workflow could be further optimized to save usage -> returns a prompt for the user to feed back into their grokbot for the grokbot to follow these optimizations

wait how do you analyze the grokbot trace if you don't use ai

Which of the following features from the assignment writeup does your project include? (ideally 2+)
*
Frontend-backend communication (e.g., fetch + API endpoint)
Thoughtful third-party API usage with secure keys
Use of a database
Use of Expo and/or React Native or something else that allows it to run on a physical phone
Substantial data analysis or visualization
Exceptionally rich interactivity through a technology we haven't explored yet, like WebGL
Use of a computer vision or ML module/algorithm

which of these does this project have

host this on vercel

## 2026-11-25

Deploy with the configured hosting account and verify imports, copy buttons, saved runs, and comparison at the public URL. Add the project link to my portfolio if you have access to the repo.

Test the full flow with the sanitized sample. If you have access to Grok Bot and its usage export, run a baseline and revised workflow with the same input, check both outputs, and verify the token totals against the CSV. Use browser testing to catch and fix usability issues. Clearly label sample results and any checks you couldn't perform.

Add 3 to 5 meaningful tests and set up GitHub Actions to run them on every push. Cover CSV parsing, timezone and window boundaries, duplicate ids, and comparison totals.

Save analyzed runs in the browser without storing the raw CSV or account identifiers. Let me compare two runs of the same task by token usage, step changes, and whether they passed the same success check.

Add a copyable Grok Bot prompt for each finding. Each prompt should change one thing and keep the same task, input, and output requirements.

Show the workflow steps in order with their actions, tool calls, and results. Flag repeated lookups, failed actions with fallbacks, and repeated status updates only when the trace supports it. Show the step numbers and explain each finding.

Show total tokens, new input, cache reads, cache writes, output, and matched billing rows. Label it "usage in the run window" and handle missing data.

Match usage CSV rows to the trace's start and end times. Handle timezone offsets, include the start and exclude the end, filter to grok-bot, and dedupe by billing item id.

## 2026-11-24

Accept the trace structure from my sample. Show the task, steps, and result, and let me confirm or fix the run times before analyzing it.

Parse the personal unified usage export, including event time, product, and the token counts inside Usage. Show an error if I upload the daily or hourly totals CSV.

Let me upload the usage events CSV and paste the run trace JSON. Show where to get both and add a button to try the sample.

Add a copyable prompt that asks Grok Bot for the task, input, steps in order, tool calls, and final result as JSON. Ask for start and end times with a timezone. Use null for unknowns.

Make a small sanitized sample from the usage events CSV and run trace. Remove emails, account ids, and private details. Keep the real file structure.

Set up React, TypeScript, and Vite. Start this log. Ignore raw exports and secrets. Remote: https://github.com/a-gupta123/grokoptimization.git

Write a short spec for a site that takes a Grok bot usage CSV and run trace, finds possible inefficiencies, and gives prompts to test changes. Use one repeatable task for the demo.
