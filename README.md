# 🚢 Shiplog

**The public changelog for everything built on Gno.land.**

Shiplog is a Gno realm where builders post release notes for their projects. Each release is a transaction, so its time, author and contents are public and permanent. Projects keep a public roadmap and earn weekly shipping streaks. People follow projects, react to releases and tip builders in GNOT, straight to the builder's wallet. Builders unlock achievements as they build a track record.

Realms can post too. A realm that registers a project owns it: only that realm's code can post to it, and each post is marked **realm-verified**. One line in a realm's `init()` is enough for every deployment to announce itself.

| | |
|---|---|
| Web app | https://dannytrillion.github.io/shiplog/ |
| Mainnet | `gno.land/r/<address>/shiplog`: *link added after deploy* |
| Testnet (onyx-1) | [`gno.land/r/g1akyma4z45flcfxh0ys037qpks5rp99txjgf9n4/shiplog/v2`](https://onyx.testnets.gno.land/r/g1akyma4z45flcfxh0ys037qpks5rp99txjgf9n4/shiplog/v2) |
| Example realm (testnet) | [`gno.land/r/g1akyma4z45flcfxh0ys037qpks5rp99txjgf9n4/shipbot/v2`](https://onyx.testnets.gno.land/r/g1akyma4z45flcfxh0ys037qpks5rp99txjgf9n4/shipbot/v2) |
| Demo video | *link* |

## Why

Shipping is the easy part. Telling people you shipped is harder. Today a Gno project's updates are scattered across X posts, Discord messages and commit logs, and nothing ties an update to the code on chain.

Shiplog puts the changelog next to the code:

- **For builders**: one place to post updates and plans, a streak that rewards shipping often, and tips from the people who use your work.
- **For users**: one feed of the projects they care about, and a way to back them.
- **For realms**: a way to publish their own updates from code that no one else can fake.
- **For the ecosystem**: a live record of who is building what, readable by any realm or app.

## Features

- **Projects**: slug, name, tagline, link and category (DeFi, Gaming, Social, Tools, Infra, AI, DAO, NFT, Other). Up to 10 maintainers, people or realms. Ownership can be transferred.
- **Releases**: version, type (🎉 launch, ✨ feature, ⚡ improvement, 🛠️ fix, 🔒 security, ⚠️ breaking), title, markdown notes and an optional commit or changelog link.
- **Public roadmap**: up to 50 planned items per project. Marking one done can link the release that shipped it.
- **Reactions**: 🚀 🔥 👏 ❤️ 👀 on every release. Calling again removes your reaction.
- **Tips in GNOT**: attach GNOT to `Tip` and it goes to the project owner in the same transaction. Shiplog never holds funds. Tips are counted per release, per project and per builder.
- **Streaks and heatmaps**: consecutive Monday-to-Sunday weeks with a release, plus each project's best streak, and a 20-week heatmap per project and for all of Shiplog.
- **Achievements**: Early Shipper, First Ship, Regular, Shipping Machine, On a Roll, Unstoppable, Crowd Favorite, Backed and Patron, worked out from on-chain stats.
- **Follow and feed**: a personal feed of the projects you follow.
- **Realm-verified releases**: projects registered by a realm can only be posted to by that realm's code.
- **JSON API in the realm**: `Render("api/...")` returns JSON, so the web app (or anyone) reads Shiplog with a plain `vm/qrender` query. There's no backend and no indexer.
- **Events** for indexers: `ProjectRegistered`, `Shipped`, `Reacted`, `Tipped`, `Followed`, `RoadmapItemAdded` and more.

## Using it

### The web app

[`web/`](web/) is a React + TypeScript + Tailwind app. It reads the realm's JSON API directly from the network's RPC and signs with the [Adena](https://adena.app) wallet. Its pages:

- **Home**: live stats, latest releases, network heatmap and trending projects.
- **Explore**: search, category filters, and sorting by trending, recently shipped, newest, streak, most tipped or most releases.
- **Live feed**: everyone's releases, or only the projects you follow, filtered by release type.
- **Leaderboard**: streaks, most loved, most tipped, most releases.
- **Project page**: ship, edit, follow and tip; react to releases; a roadmap you can edit; a heatmap.
- **Builder profile**: stats, achievements and projects.

It's deployed to GitHub Pages by [`.github/workflows/pages.yml`](.github/workflows/pages.yml). Switch networks (mainnet or testnet) from the top bar.

### gnoweb (on-chain fallback)

The realm also renders full pages in gnoweb: home, project, release, builder and about pages, with forms for Register and Ship and links for React, Tip and Follow.

### From the command line (gnokey)

```sh
REALM=gno.land/r/<address>/shiplog
CHAIN="-chainid gnoland-1 -remote https://rpc.gno.land:443"
TX="-gas-fee 100000ugnot -gas-wanted 50000000 -broadcast $CHAIN"

gnokey maketx call -pkgpath $REALM -func Register \
  -args my-app -args "My App" -args "What it does" -args "https://github.com/me/my-app" -args tools $TX mykey

gnokey maketx call -pkgpath $REALM -func Ship \
  -args my-app -args v1.0.0 -args launch -args "First release" -args "- Added X
- Fixed Y" -args "https://github.com/me/my-app/releases/tag/v1.0.0" $TX mykey

# Tip release #1 of my-app 5 GNOT
gnokey maketx call -pkgpath $REALM -func Tip -args my-app -args 1 -send 5000000ugnot $TX mykey
```

### From a realm

```go
import "gno.land/r/<address>/shiplog"

func init(cur realm) {
	shiplog.Register(cross(cur), "my-app", "My App", "What it does", "https://github.com/me/my-app", "tools")
	shiplog.Ship(cross(cur), "my-app", "v1.0.0", "launch", "Deployed", "First version is live.", "")
}
```

[`shipbot/`](shipbot/shipbot.gno) is a complete example. At deploy it registers itself and posts its first release from `init()`. After that, its admin can post new releases with `Announce`, which go out from the realm's own code.

## API

### Transactions

| Function | Who can call | What it does |
|---|---|---|
| `Register(slug, name, tagline, link, category)` | anyone | Creates a project owned by the caller (user or realm) |
| `UpdateProject(slug, name, tagline, link, category)` | owner | Edits the project's details |
| `AddMaintainer` / `RemoveMaintainer(slug, addr)` | owner | Manages who can post |
| `TransferOwnership(slug, newOwner)` | owner | Hands the project over |
| `Ship(slug, version, kind, title, notes, link) int` | owner, maintainers | Posts a release and returns its number |
| `AddRoadmapItem(slug, title) int` | owner, maintainers | Adds a planned item |
| `CompleteRoadmapItem(slug, id, release)` | owner, maintainers | Marks it shipped; `release` 0 links none |
| `RemoveRoadmapItem(slug, id)` | owner, maintainers | Deletes an item |
| `React(slug, n, reaction)` | anyone | Toggles `rocket`, `fire`, `clap`, `heart` or `eyes` |
| `Tip(slug, n)` + `-send Nugnot` | any wallet | Forwards the GNOT to the owner; `n` 0 tips the project |
| `Follow` / `Unfollow(slug)` | anyone | Manages the caller's feed |

An empty kind means `feature`. An empty category means `other`. `Tip` must be called directly from a wallet (`IsUserCall`), because only then does `OriginSend` describe coins that really reached the realm.

### Reads

For realms: `GetProject`, `LatestRelease`, `GetBuilder`, `ShippedBy`, `AchievementsOf`, `Achievements`, `IsFollowing`, `HasReacted`. These return value copies, never pointers into Shiplog's state.

For apps, `Render` paths return JSON:

| Path | Returns |
|---|---|
| `api/stats` | Totals, releases this week, global heatmap |
| `api/meta` | Categories, kinds, reactions, achievement list |
| `api/projects?category=&q=&sort=&offset=&limit=` | Projects. Sorts: `trending`, `new`, `updated`, `streak`, `supported`, `releases` |
| `api/project/<slug>?viewer=` | Project, maintainers, roadmap, heatmap, `following`, `canPost` |
| `api/releases/<slug>?offset=&limit=&viewer=` | A project's releases, newest first |
| `api/release/<slug>/<n>?viewer=` | One release and its project |
| `api/feed?following=<addr>&kind=&offset=&limit=&viewer=` | The global or personal feed |
| `api/builder/<addr>` | Stats, achievements, projects, follows |

`viewer` fills in `mine` (that address's reactions) on each release. Pages hold at most 50 items. Strings escape `<` as `<`.

```sh
curl -s https://rpc.gno.land:443 -d '{"jsonrpc":"2.0","id":1,"method":"abci_query","params":{"path":"vm/qrender","data":"'$(printf 'gno.land/r/<address>/shiplog:api/stats' | base64)'"}}'
```

Limits: slug 3–32 characters (`a-z`, `0-9`, `-`); name 48 bytes; tagline 140; link 200 (http or https only); version 24 with no spaces; title 100; notes 2,000; roadmap item 120 and 50 items.

## How it's built

```
shiplog/
├── realm/                gno.land/r/<address>/shiplog
│   ├── shiplog.gno       state, transactions, validation, streaks, tips
│   ├── achievements.gno  achievement rules
│   ├── api.gno           JSON API under Render("api/...")
│   ├── render.gno        gnoweb pages (mux router)
│   ├── fragments.gno     shared markdown pieces: cards, reactions, labels
│   ├── ui.gno, heatmap.gno  SVG banner and heatmap
│   └── shiplog_test.gno  13 tests
├── shipbot/              example realm that ships from code
├── web/                  React app (Vite, TypeScript, Tailwind, Adena)
│   └── src/world/        the 3D harbor behind the landing page (three.js, react-three-fiber)
└── deploy.sh             rewrites package paths to your namespace and deploys
```

Design notes:

- **State** is a set of `avl.Tree`s: projects by slug, and for each project its releases (zero-padded keys, so they sort), releases per day and roadmap items. A global feed tree uses `seqid` keys. Follows, reactions and ownership are tree keys such as `"addr/slug"`, so a user's feed or projects come from one range scan.
- **Caller identity** comes from `cur.Previous()` in crossing functions, never `unsafe.PreviousRealm()`. A caller counts as a realm only if it isn't a user, so `gnokey maketx run` scripts count as their user, not as a verified realm.
- **Tips can't be faked.** `Tip` needs a direct wallet call and exactly one positive `ugnot` coin, and forwards it with the realm's banker in the same call. A test covers the transfer, the stats and every rejection path.
- **No pointers leak.** Read functions return copies. Shiplog's trees are never exposed.
- **Untrusted input is safe everywhere.** In gnoweb, names and titles go through `sanitize.InlineText` and notes through `sanitize.BlockquoteRich` with `<` escaped. Links must be http(s). The JSON encoder escapes control characters and `<`. The web app renders markdown to React elements without `innerHTML` and allows only http(s) links.
- **Gas.** A full project page renders in about 60M gas, about 2% of the query limit. List endpoints scan bounded windows.
- **The harbor is live data.** The landing page sits on one 3D night port built from the chain: each project runs a shipyard with its pixel mascot (extruded into voxels from the same sprite as its avatar), the latest release launches down the slipway, tips flow as coins from the realm vault to tipped builders, the plaza screens show the feed and the top streaks, and Shipbot works the realm factory. The camera flies between these as you scroll. Buildings, ships and props are [Kenney](https://kenney.nl)'s CC0 kits, recolored for night by rewriting their palette texture at load.

## Development

You need the [Gno toolchain](https://github.com/gnolang/gno/releases) (`gno`, `gnokey`, `gnodev`) and Node 22.

```sh
cd realm   && gno test -v .   # 13 tests: tips, reactions, roadmap, achievements, API, permissions, escaping
cd shipbot && gno test -v .   # realm-to-realm integration

# Local chain + gnoweb at http://127.0.0.1:8888/r/demo/shiplog
gnodev local -paths gno.land/r/demo/shiplog,gno.land/r/demo/shipbot

# Web app at http://localhost:5173 (uses the local chain on localhost)
cd web && npm install && npm run dev
```

The code uses `gno.land/r/demo/...` paths for local work. `deploy.sh` rewrites them to your address:

```sh
./deploy.sh testnet mykey https://github.com/me/shiplog            # deploys shiplog
# wait until the package shows "passed" on the network's gpas page, then:
./deploy.sh testnet mykey https://github.com/me/shiplog shipbot
```

## License

MIT. The 3D models in `web/public/models` are by [Kenney](https://kenney.nl) (Pirate Kit, City Kit Industrial, City Kit Commercial), released under CC0.
