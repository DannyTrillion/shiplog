# 🚢 Shiplog

**The public changelog for everything built on Gno.land.**

Shiplog is a Gno realm where builders post release notes for their projects. Each release is a transaction, so its time, author and contents are public and permanent. People can follow projects, get a feed of the updates that matter to them, and cheer releases they like. Every project gets a page with a shipping heatmap and a weekly streak.

Realms can post too. A realm that registers a project owns it: only that realm's code can post to it, and each post is marked 🤖 **realm-verified**. One line in a realm's `init()` is enough for every deployment to announce itself.

| | |
|---|---|
| Mainnet | `gno.land/r/<address>/shiplog`: *link added after deploy* |
| Testnet (onyx-1) | `gno.land/r/<address>/shiplog`: *link added after deploy* |
| Example realm | `gno.land/r/<address>/shipbot` |
| Demo video | *link* |

## Why

Shipping is the easy part. Telling people you shipped is harder. Today a Gno project's updates are scattered across X posts, Discord messages and commit logs, and nothing ties an update to the code on chain.

Shiplog puts the changelog next to the code:

- **For builders**, one place to post updates, with a streak that rewards shipping often.
- **For users**, one page to follow the projects they use.
- **For realms**, a way to publish their own updates from code that no one else can fake.
- **For the ecosystem**, a live record of who is building what.

## Features

- **Projects**: register with a slug, name, tagline and link. Add up to 10 maintainers (people or realms). Transfer ownership.
- **Releases**: version, title and markdown notes (lists, bold, links and code work). Notes are sanitized on render.
- **Heatmap**: a calendar of releases per day over the last 20 weeks, drawn as SVG in the realm. There's one per project and one for all of Shiplog.
- **Weekly streaks**: consecutive weeks with at least one release. A streak survives until a full week is missed. The home page ranks projects by streak.
- **Follow and feed**: follow projects and read their releases at `:u/<your address>`.
- **Cheers**: one cheer per address per release.
- **Realm-verified releases**: projects registered by a realm can only be posted to by that realm's code.
- **Read API for other realms**: `GetProject`, `LatestRelease`, `IsFollowing` and `HasCheered` return plain copies, never pointers into Shiplog's state.
- **Events** for indexers: `ProjectRegistered`, `Shipped`, `Cheered`, `Followed` and more.

## Using it

### In the browser (gnoweb + Adena)

Open the realm page. Every action is a link: **Register a project**, **Ship a release**, **Follow**, **Cheer**. Each one opens gnoweb's transaction form, and you sign with the [Adena](https://adena.app) wallet.

Pages:

| Path | What it shows |
|---|---|
| `:` | Home: totals, global heatmap, streak leaderboard, latest releases |
| `:p/<slug>` | A project: badges, heatmap, releases (paginated with `?page=`) |
| `:p/<slug>/<n>` | One release |
| `:u/<address>` | A builder: their projects and the feed of projects they follow |
| `:about` | How it works and how to integrate |

### From the command line (gnokey)

```sh
REALM=gno.land/r/<address>/shiplog
CHAIN="-chainid gnoland-1 -remote https://rpc.gno.land:443"

gnokey maketx call -pkgpath $REALM -func Register \
  -args my-app -args "My App" -args "What it does" -args "https://github.com/me/my-app" \
  -gas-fee 1000000ugnot -gas-wanted 30000000 -broadcast $CHAIN mykey

gnokey maketx call -pkgpath $REALM -func Ship \
  -args my-app -args v1.0.0 -args "First release" -args "- Added X
- Fixed Y" \
  -gas-fee 1000000ugnot -gas-wanted 30000000 -broadcast $CHAIN mykey
```

### From a realm

```go
import "gno.land/r/<address>/shiplog"

func init(cur realm) {
	shiplog.Register(cross(cur), "my-app", "My App", "What it does", "https://github.com/me/my-app")
	shiplog.Ship(cross(cur), "my-app", "v1.0.0", "Deployed", "First version is live.")
}
```

[`shipbot/`](shipbot/shipbot.gno) is a complete example. At deploy it registers itself and posts its first release from `init()`. After that, its admin can post new releases with `Announce`, which go out from the realm's own code. Its `Render` reads the latest release back with `shiplog.LatestRelease`.

## API

| Function | Who can call | What it does |
|---|---|---|
| `Register(slug, name, tagline, link)` | anyone | Creates a project owned by the caller (user or realm) |
| `UpdateProject(slug, name, tagline, link)` | owner | Edits the project's details |
| `AddMaintainer(slug, addr)` / `RemoveMaintainer` | owner | Manages who can post |
| `TransferOwnership(slug, newOwner)` | owner | Hands the project over |
| `Ship(slug, version, title, notes) int` | owner, maintainers | Posts a release and returns its number |
| `Cheer(slug, n)` | anyone, once per release | Cheers a release |
| `Follow(slug)` / `Unfollow(slug)` | anyone | Adds or removes a project from the caller's feed |
| `GetProject`, `LatestRelease`, `IsFollowing`, `HasCheered` | read-only | For other realms and clients |

Limits: slug 3–32 characters (`a-z`, `0-9`, `-`); name 48 bytes; tagline 140; link 200 (http or https only); version 24 with no spaces; title 100; notes 1,500.

## How it's built

```
shiplog/
├── realm/            gno.land/r/<address>/shiplog
│   ├── shiplog.gno   state, public API, validation, streaks
│   ├── render.gno    gnoweb pages (mux router), links, leaderboard
│   ├── heatmap.gno   SVG heatmap, written by hand to keep render gas low
│   └── shiplog_test.gno
├── shipbot/          gno.land/r/<address>/shipbot: example realm that ships from code
└── deploy.sh         rewrites package paths to your namespace and deploys
```

Design notes:

- **State** is a set of `avl.Tree`s: projects by slug, and for each project its releases (keys are zero-padded, so they sort in order) and releases per day. A global feed tree uses `seqid` keys. Followers, cheers and ownership are tree keys such as `"addr/slug"`, so a user's feed or projects come from one range scan.
- **Caller identity** comes from `cur.Previous()` in crossing functions, never from `unsafe.PreviousRealm()`. A caller counts as a realm only if it isn't a user (`IsUser()`), so `gnokey maketx run` scripts count as their user, not as a verified realm.
- **No pointers leak.** Read functions return value copies (`ProjectInfo`, `Release`). Shiplog's trees are never exposed.
- **Rendering is safe for untrusted input.** Names, titles and versions go through `sanitize.InlineText`. Notes go through `sanitize.BlockquoteRich` with `<` escaped, so user markdown stays inside a quote block and can't fake page headings. Links must be http(s) and are checked again with `sanitize.URL`. Path segments are looked up and never echoed back.
- **Gas.** The heatmap reads only the 20-week window with one range scan and writes SVG directly. A full project page renders in about 60M gas, about 2% of the query limit. The leaderboard scans at most 500 projects.
- **Streaks** use Monday-to-Sunday weeks from block time. A streak counts back from this week, or from last week if nothing has shipped yet this week.

## Development

You need the [Gno toolchain](https://github.com/gnolang/gno/releases) (`gno`, `gnokey`, `gnodev`).

```sh
cd realm   && gno test -v .   # 8 tests: permissions, validation, streaks, rendering, escaping
cd shipbot && gno test -v .   # realm-to-realm integration

# Local chain + gnoweb at http://127.0.0.1:8888/r/demo/shiplog
gnodev local -paths gno.land/r/demo/shiplog,gno.land/r/demo/shipbot
```

The code uses `gno.land/r/demo/...` paths for local work. `deploy.sh` rewrites them to your address:

```sh
./deploy.sh testnet mykey https://github.com/me/shiplog            # deploys shiplog
# wait until the package shows "passed" on the network's gpas page, then:
./deploy.sh testnet mykey https://github.com/me/shiplog shipbot
```

Deploying costs about 12 GNOT, mostly the storage deposit.

## License

MIT
