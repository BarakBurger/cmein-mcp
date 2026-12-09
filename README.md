<p align="center">
  <img src=".github/assets/banner.png" alt="CMeIn MCP server: ask your AI about your dating photos. Server address https://mcp.cmein.com/mcp, works in Claude, ChatGPT, Cursor, VS Code, Codex and Gemini CLI." width="100%">
</p>

<p align="center">
  <a href="https://cursor.com/install-mcp?name=cmein&config=eyJ1cmwiOiJodHRwczovL21jcC5jbWVpbi5jb20vbWNwIn0%3D"><img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Add CMeIn to Cursor" height="32"></a>
  <a href="https://insiders.vscode.dev/redirect/mcp/install?name=cmein&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.cmein.com%2Fmcp%22%7D"><img src="https://img.shields.io/badge/VS_Code-Install_CMeIn-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white" alt="Install CMeIn in VS Code" height="32"></a>
</p>

<p align="center">
  <a href="https://github.com/BarakBurger/cmein-mcp/actions/workflows/build.yml"><img src="https://github.com/BarakBurger/cmein-mcp/actions/workflows/build.yml/badge.svg" alt="Build status"></a>
  <a href="https://github.com/BarakBurger/cmein-mcp/releases"><img src="https://img.shields.io/github/v/release/BarakBurger/cmein-mcp" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
</p>

# CMeIn MCP server

Connect [CMeIn](https://cmein.com) to your AI assistant. Ask about dating-profile photos and get
answers from what CMeIn has actually written, with the source links. Connect your account and your
assistant can check your credits, see what you have made, find the next scene to shoot, and run
CMeIn's dating reviews: how a first date really went, how an approach went, and whether he is
serious.

CMeIn turns a handful of ordinary phone photos of you into realistic, candid photos of you out in
the world: at a cafe, on a hike, at a friend's dinner. No studio headshots, no beauty filter.

## What CMeIn makes

Photos of you that look like a friend took them, and that still look like you.

- **Your face, kept.** CMeIn holds your face, features and proportions steady. No skin smoothing,
  no slimming, no teeth whitening, no studio lighting. The test it is built against is simple:
  would someone meeting you for the first time recognise you from the photo, with no surprise?
- **From ordinary phone photos.** Two is the minimum, from different angles. The app checks your
  uploads against five key poses (straight on, turned left and right, and both profiles) and points
  out the missing ones, because more angles make a better likeness. Plain snapshots from different
  days work better than a polished set from one shoot.
- **Candid, not posed.** Real settings, ordinary light, phone-shot framing, natural skin texture.
  Over 4,500 scenes: travel and outdoors, cafes, food, sport, beach, pets, nightlife, music,
  celebrations, or describe your own. The photos come back in minutes, while you wait.
- **When one does not look like you,** say so. CMeIn tells you which reference photo caused it,
  and under its [policy](https://cmein.com/refund-policy) a photo that does not reasonably resemble
  you can get its credits back as a retry credit.
- **Your photos stay yours.** Reference photos are used to make your photos and nothing else: not
  sold, not published, not used to train models for anyone else. Generated photos are private to
  your account, and deleting the account deletes all of it.
- **Allowed on dating apps** when the photos are of you. What gets accounts removed is someone
  else's face, or a photo that misrepresents who you are.
- **No subscription.** Credit packs, priced on the [pricing page](https://cmein.com/pricing), which
  `cmein_pricing` reads live.

Photos are made in the [app](https://cmein.com), not through this connector. The connector is for
advice, your account, and the dating reviews.

## Quick start

There is nothing to install or run. CMeIn hosts the server; you add one address to your assistant:

```text
https://mcp.cmein.com/mcp
```

| Assistant | How |
|---|---|
| **Claude** (web, desktop) | Open Connectors, choose **Add custom connector**, paste the address. Free plans allow one custom connector. |
| **Claude Code** | `claude mcp add --transport http cmein https://mcp.cmein.com/mcp` |
| **ChatGPT** | Plugins, **Add**, **Create MCP App**, paste the address |
| **Cursor** | The **Add to Cursor** button above, or add it to `~/.cursor/mcp.json` (below) |
| **VS Code** | The **Install in VS Code** button above, or `code --add-mcp '{"name":"cmein","type":"http","url":"https://mcp.cmein.com/mcp"}'` |
| **Codex, Grok, Gemini CLI** | Add an HTTP MCP server with the address above |

Cursor's `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "cmein": { "url": "https://mcp.cmein.com/mcp" }
  }
}
```

Then ask it something:

- *"Are AI dating photos catfishing?"*
- *"What does CMeIn cost?"*
- *"Find me a CMeIn scene in a cafe"* (asks you to sign in to CMeIn once)
- *"Here is how my first date went. How did I really do?"* (signed in)

The six public tools work straight away. The eight account tools ask you to sign in to CMeIn once,
on one approval screen that lists exactly what you are granting.

## See it work

A real exchange in Claude Code, 2 November 2026, with the connector added:

> **You:** Are AI dating photos with cmein catfishing?
>
> *Claude called `photo_advice` on cmein*
>
> **Claude:** No, not if they're used the way CMeIn is built for. CMeIn works from a handful of your
> own ordinary phone photos. It changes where you are and what you're doing, and it's designed to
> keep your real face and build. Its own line is "the real, ordinary you, preserved": no younger
> look, no slimmer body, no sharper jaw. In the article's words: "The scenery changes; the guy does
> not."
>
> The test from CMeIn's article
> ([Are AI Dating Photos Catfishing?](https://cmein.com/blog/are-ai-dating-photos-catfishing)) is:
> **would your date recognise you instantly, with no disappointment?** CMeIn photos are made to pass
> that test.
>
> The tool can't make the photos honest for you, though. Two things are still up to you:
>
> - **Pick scenes that are true to your life.** A surf photo when you've never surfed is still a
>   broken promise, whoever made it.
> - **Don't post a result that doesn't look like you.** If one comes out looking unlike you, leave
>   it out.
>
> Note: this is CMeIn's own description of its product, not an independent review.

The answer comes from CMeIn's own article, and the link is there so you can check it.

## Tools

### No account needed

| Tool | Ask it | What it does |
|---|---|---|
| `photo_advice` | "Are AI dating photos catfishing?" | Answers from CMeIn's [published articles](https://cmein.com/blog), with the passages and their links |
| `cmein_pricing` | "What does CMeIn cost?" | Reads the live [pricing page](https://cmein.com/pricing), so the figure is current |
| `see_examples` | "Show me what the photos look like" | Points at the [examples gallery](https://cmein.com/examples) and where new work is posted |
| `find_video` | "Is there a CMeIn film about who pays on a first date?" | Finds the short on [YouTube](https://www.youtube.com/@cmein-ai/shorts) and links it |
| `cmein_info` | "What is the refund policy?" | Reads the policy page itself: [FAQ](https://cmein.com/faq), [refunds](https://cmein.com/refund-policy), [terms](https://cmein.com/terms), [privacy](https://cmein.com/privacy) and more |
| `contact_us` | "Ask CMeIn whether my photos would work" | Sends a message to a real person, who replies by email |

### With your CMeIn account

One approval screen on cmein.com lists exactly what you are granting.

| Tool | Ask it | Scope |
|---|---|---|
| `my_credits` | "How many CMeIn credits do I have?" | `credits:read` |
| `my_generations` | "What have I generated lately?" | `photos:read` |
| `find_scene` | "Find me a CMeIn scene in a cafe" | `scenes:read`, searches over 4,500 scenes |
| `request_credits_back` | "Ask CMeIn for credits back, it does not look like me" | `support:write`, opens a request a person answers |
| `first_date_review` | "Here is how my first date went. How did I do?" | `reviews:write`, how it went, what she was signalling, what to do next |
| `pickup_review` | "I walked over to a woman at a cafe. How did it go?" | `reviews:write`, how the approach went and what to change |
| `is_he_serious` | "Is he serious about me? Here are our messages" | `reviews:write`, whether he wants something real or short, from a date, messages or both |
| `get_review` | (used by the assistant) | `reviews:write`, collects a review that took longer than one call |

#### The dating reviews

The same reviewer that runs on [cmein.com/first-date-review](https://cmein.com/first-date-review),
[/pickup-review](https://cmein.com/pickup-review) and [/is-he-serious](https://cmein.com/is-he-serious).

- **Free.** They use the free reviews your account gets each day. Through this connector they never
  spend credits. When today's free ones are used, the tool says so and links the page, where you
  can carry on with credits yourself.
- **Asked first.** Before anything is sent, your assistant shows you what will go to CMeIn's AI
  providers (Microsoft Azure OpenAI and OpenAI) and asks. The review runs only after you say yes,
  and only on the exact text you were shown.
- **Saved to your account**, where you can find and delete it on the review's page.
- **First date practice** is a back-and-forth rehearsal, so it stays on
  [its page](https://cmein.com/first-date-practice). `cmein_info` can describe it.

### What it does not do

- **It does not generate photos.** That happens in the [app](https://cmein.com).
- **Your photographs never pass through it.** "What have I made" answers with scenes and dates, not
  images. Routing your pictures through another company's chat logs buys you nothing.
- **It cannot spend your credits.** There is no write scope for photos, and the dating reviews run
  only on your free daily reviews, by design.

## Tool reference

<details>
<summary>Parameters and limits for all fourteen tools</summary>

Read from the server's `tools/list`. Read-only tools change nothing. `contact_us` and
`request_credits_back` send a message to a person at CMeIn; the three reviews send your text to the
reviewer after you confirm, and use one free review each.

| Tool | Parameters | Read-only |
|---|---|---|
| `photo_advice` | `question` string, required, up to 500 chars; `limit` 1 to 5, default 3 | yes |
| `cmein_pricing` | none | yes |
| `see_examples` | none | yes |
| `find_video` | `about` string, up to 300 chars, empty for the newest; `limit` 1 to 5, default 3 | yes |
| `cmein_info` | `topic`, required: `pricing`, `examples`, `faq`, `about`, `refund`, `careers`, `guides`, `bestAngle`, `isHeSerious`, `firstDateReview`, `pickupReview`, `firstDatePractice`, `terms`, `privacy` | yes |
| `contact_us` | `email`, `subject`, `message` required (255, 200, 5000 chars); `name` optional | no, sends a message |
| `my_credits` | none | yes |
| `my_generations` | `limit` 1 to 25, default 10 | yes |
| `find_scene` | `q` place, activity or setting, up to 80 chars; `limit` 1 to 40, default 12 | yes |
| `request_credits_back` | `reason` required, up to 5000 chars; `generationId` optional, from `my_generations` | no, opens a request |
| `first_date_review` | `story` 250 to 8000 chars, required; `label` optional; `confirm_code` from the preview | no, uses one free review |
| `pickup_review` | `opener` 3 to 300 chars and `story` 200 to 5000 chars, required; `venue`, `duration`, `ending` optional, from fixed lists; `label`; `confirm_code` | no, uses one free review |
| `is_he_serious` | `story` 250 to 8000 chars and/or `messages` 200 to 12000 chars; `his_name` optional; `label`; `confirm_code` | no, uses one free review |
| `get_review` | `kind` (one of the three) and `run_id`, both required | yes |

Ask your assistant to list the tools to see the exact schemas it received.

</details>

## How it works

- **Advice** is BM25 search over CMeIn's own articles, with the title and target keyword weighted.
  It returns passages and links, not a summary, so the assistant can quote and you can check.
- **Prices, policies and pages** are fetched live from cmein.com through a fixed allow-list of
  paths. Nothing is answered from memory.
- **Account tools** are thin calls to cmein.com's API carrying your own access token. This server is
  an OAuth resource server only: it holds no secrets, mints no tokens, and verifies each token
  against cmein.com's published signing keys, checking the issuer and that the token was issued for
  this server (RFC 8707). Credits, terms and limits are enforced by cmein.com, not here.

## Self-hosting (optional)

You do not need this to use CMeIn; the hosted address above is the normal way. To run your own
copy, Node 22 or newer:

```bash
npm install
npm run build
node dist/index.js
```

It listens on port 8000 and syncs the articles on boot. `GET /health` answers 503 until the article
index is built, then 200.

| Env | Default | |
|---|---|---|
| `PORT` | `8000` | |
| `CMEIN_ORIGIN` | `https://cmein.com` | where articles, pages and the account API come from |
| `MCP_RESOURCE` | `https://mcp.cmein.com/mcp` | the audience a token must carry |
| `BLOG_SYNC_MINUTES` | `60` | how often the article copy refreshes |
| `PAGE_CACHE_MINUTES` | `30` | how long a fetched page is reused |
| `VIDEO_SYNC_MINUTES` | `180` | how often the video feed refreshes |
| `YOUTUBE_API_KEY` | unset | films from the YouTube Data API; unset, or when it fails, from the RSS feed |

A self-hosted copy serves the public tools fine. The account tools are meant for the hosted
address: CMeIn issues tokens for `https://mcp.cmein.com/mcp` only.

A `Dockerfile` is included: a two-stage build that runs as a non-root user with a health check.

## Links

### Use CMeIn

- [cmein.com](https://cmein.com) on the web, or the app on the
  [App Store](https://apps.apple.com/app/id6777321629) and
  [Google Play](https://play.google.com/store/apps/details?id=com.cmein.ai)
- [Pricing](https://cmein.com/pricing): the credit packs. `cmein_pricing` reads this page live, so
  no price is copied into this repo.
- [The Wingman](https://cmein.com/wingman): photos, a bio and your messages, worked on with you
- [Best Angle](https://cmein.com/best-angle): a free tool that ranks your photos and names the one
  to lead with

### Where the answers come from

- [Blog](https://cmein.com/blog) and [Guides](https://cmein.com/guides): what `photo_advice` searches
- [YouTube shorts](https://www.youtube.com/@cmein-ai/shorts): what `find_video` finds

### Also from CMeIn

- [cmein-makeup](https://github.com/BarakBurger/cmein-makeup): the on-device makeup try-on engine
  behind cmein.com/makeup, open source

### This connector

- [cmein.com/mcp](https://cmein.com/mcp): the same connector explained for people, not developers
- A question or a bug: [open an issue](https://github.com/BarakBurger/cmein-mcp/issues), or ask the
  connector itself with `contact_us`

### Follow CMeIn

[Instagram](https://www.instagram.com/cmein.app/) ·
[Threads](https://www.threads.com/@cmein.app) ·
[Facebook](https://www.facebook.com/people/CMeIn/61590427634614/) ·
[YouTube](https://www.youtube.com/@cmein-ai/shorts)

## License

[MIT](LICENSE)
