# Deploying the demo on Render (free plan)

This puts two services online: the API (Docker) and the website (static). Everything is set in
[render.yaml](../render.yaml) except one secret, which you type yourself.

**Never add a payment card or turn on billing, on Render or in Google AI Studio.** Render's free-plan page
doesn't ask for a card. Without one, Render pauses free services when a free allowance runs out instead of
charging. If Render asks for a card at any step, stop there.

## Before you start

1. Decide the branch: `next` to try it before merging, or `master` after merging.
2. Check that branch is pushed and its checks are green on GitHub.
3. Have your Gemini API key open in [Google AI Studio](https://aistudio.google.com/api-keys). Its project must
   be on the free tier.

## Create it

1. Sign in at https://dashboard.render.com with GitHub.
2. If `buywise-api-staging` and `buywise-web-staging` are already there from August, skip to
   [Services already exist](#services-already-exist).
3. Click **New > Blueprint**, then **Connect** next to the `BUYWISE` repository.
4. Fill in the form with the values below.
5. Check that it lists exactly two services and that both are free. Then click **Deploy Blueprint**.

| What Render asks for | What you type |
| --- | --- |
| Blueprint name | `buywise` |
| Branch | `next` or `master`, from step 1 above |
| Blueprint path | Leave the default, `render.yaml` |
| `GEMINI_API_KEY` | Paste your key here, and nowhere else |

You type nothing else. The two services find each other's addresses by themselves. The first build takes
several minutes.

## Services already exist

1. Open the Blueprint, go to **Settings** and set the branch. Then use **Manual sync** on the Blueprint page.
2. Render only asks for `GEMINI_API_KEY` when it first creates a service. So open `buywise-api-staging`, go to
   **Environment**, add `GEMINI_API_KEY` with your key, and save.
3. On each service, choose **Manual Deploy > Deploy latest commit**. Do the API first.

## Check it

Use the two addresses Render shows, in PowerShell:

```powershell
$api = "PASTE-THE-API-ADDRESS"
Invoke-RestMethod "$api/health"
Invoke-RestMethod "$api/ready"
```

Then open the website address and try:

| Type | You should see |
| --- | --- |
| `laptop under 70000 for coding` | "Read by Google Gemini", a top pick and a best value option |
| `write me a poem` | "Nothing to recommend for that" |
| `guitar for beginners` | "The demo has no samples for “guitar”" |

If it says "Backup word rules", the key is missing or wrong, or the limit was reached. Fix it under
**Environment** on the API service.

## What to expect

- The API sleeps after 15 minutes without visitors. The next search takes about a minute, and the page says so.
- The API accepts 400 searches and questions a day in total, below Gemini's 500 free requests. After that the
  page says the limit is reached. The count restarts when the API sleeps, so on a busy day Gemini's own limit can
  come first. The word rules then take over.
- Free services share 750 running hours a month.
- New commits don't go live by themselves. Use **Manual Deploy > Deploy latest commit** on each service.
- To undo a bad deploy, open the service's Deploys page and roll back to the earlier one.
- To take the site down, suspend both services in their Settings.
