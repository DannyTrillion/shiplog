package shiplog

import (
	"sort"
	"strconv"
	"strings"
	"time"

	"gno.land/p/moul/txlink/v0"
	"gno.land/p/nt/markdown/sanitize/v0"
	"gno.land/p/nt/mux/v0"
)

const (
	homeFeedSize    = 15
	homeBoardSize   = 10
	projectPageSize = 10
	userFeedSize    = 20
	maxScan         = 500 // most projects scanned for the leaderboard
)

// repoURL is the project's source code.
const repoURL = "https://github.com/DannyTrillion/shiplog"

var (
	router   = mux.NewRouter()
	basePath string // e.g. "/r/g1.../shiplog", for links between pages
)

func init(cur realm) {
	basePath = strings.TrimPrefix(cur.PkgPath(), "gno.land")
	router.HandleFunc("", renderHome)
	router.HandleFunc("about", renderAbout)
	router.HandleFunc("p/{slug}", renderProject)
	router.HandleFunc("p/{slug}/{n}", renderRelease)
	router.HandleFunc("u/{addr}", renderUser)
	seedOwnProject(cur)
	router.SetNotFoundHandler(func(res *mux.ResponseWriter, req *mux.Request) {
		res.Write("# Not found\n\n[Back to Shiplog](" + basePath + ")\n")
	})
}

// seedOwnProject makes Shiplog's first project Shiplog itself, owned by the
// deployer, who can post its future releases like any other builder.
func seedOwnProject(cur realm) {
	Register(cur, "shiplog", "Shiplog", "The public changelog for everything built on Gno.land", repoURL)
	Ship(cur, "shiplog", "v1.0.0", "Shiplog is live", "Register a project, ship releases, follow builders and cheer their updates. Realms can post their own releases from code.")
}

// Render shows Shiplog's pages in gnoweb.
func Render(path string) string {
	return router.Render(path)
}

// ---- Pages ----

func renderHome(res *mux.ResponseWriter, req *mux.Request) {
	now := time.Now()
	var b strings.Builder

	b.WriteString("# 🚢 Shiplog\n\n")
	b.WriteString("**The public changelog for everything built on Gno.land.**\n\n")
	b.WriteString("Post an update and it shows up here, on your project page and in your followers' feeds. ")
	b.WriteString("Realms can post their own releases from code, marked 🤖 *realm-verified*.\n\n")
	b.WriteString("[➕ Register a project](" + txlink.Call("Register") + ") · ")
	b.WriteString("[🚀 Ship a release](" + txlink.Call("Ship") + ") · ")
	b.WriteString("[📖 How it works](" + basePath + ":about)\n\n")

	b.WriteString("> " + bold(plural(projects.Size(), "project")) + " · " +
		bold(plural(feed.Size(), "release")) + " · " + bold(plural(totalCheers, "cheer")) + "\n\n")

	b.WriteString(renderHeatmap(globalDay, now, "Releases per day across all projects") + "\n\n")

	b.WriteString("## 🔥 Shipping streaks\n\n")
	board := leaderboard()
	if len(board) == 0 {
		b.WriteString("*No projects yet. [Register the first one](" + txlink.Call("Register") + ").*\n\n")
	} else {
		b.WriteString("| | Project | Weekly streak | Releases | Followers | Last shipped |\n")
		b.WriteString("|---|---|---|---|---|---|\n")
		for i, pi := range board {
			last := "–"
			if pi.Releases > 0 {
				last = ago(pi.LastShipped, now)
			}
			b.WriteString("| " + strconv.Itoa(i+1) + " | " + projectLink(pi.Slug, pi.Name) + realmBadge(pi.RealmPath) +
				" | " + streakText(pi.WeekStreak) +
				" | " + strconv.Itoa(pi.Releases) +
				" | " + strconv.Itoa(pi.Followers) +
				" | " + last + " |\n")
		}
		b.WriteString("\n")
	}

	b.WriteString("## 🆕 Latest releases\n\n")
	if feed.Size() == 0 {
		b.WriteString("*Nothing shipped yet.*\n")
	}
	feed.ReverseIterateByOffset(0, homeFeedSize, func(_ string, v any) bool {
		e := v.(feedEntry)
		p := mustProject(e.slug)
		b.WriteString(releaseLine(p, p.release(e.n), now))
		return false
	})

	res.Write(b.String())
}

func renderProject(res *mux.ResponseWriter, req *mux.Request) {
	p, ok := projects.Get(req.GetVar("slug")).(*Project)
	if !ok {
		res.Write("# Project not found\n\n[Back to Shiplog](" + basePath + ")\n")
		return
	}
	now := time.Now()
	var b strings.Builder

	b.WriteString("[← Shiplog](" + basePath + ")\n\n")
	b.WriteString("# " + sanitize.InlineText(p.Name) + "\n\n")
	if p.Tagline != "" {
		b.WriteString("*" + sanitize.InlineText(p.Tagline) + "*\n\n")
	}

	// Badges.
	var badges []string
	if s := p.weekStreak(now); s > 0 {
		badges = append(badges, "🔥 "+streakText(s)+" streak")
	}
	if n := p.releases.Size(); n > 0 && now.Sub(p.release(n).At) < 30*24*time.Hour {
		badges = append(badges, "🚢 shipped this month")
	}
	if p.RealmPath != "" {
		badges = append(badges, "🤖 realm-verified")
	}
	if len(badges) > 0 {
		b.WriteString("**" + strings.Join(badges, " · ") + "**\n\n")
	}

	// Facts.
	b.WriteString("- **Owner:** " + ownerText(p) + "\n")
	if link := sanitize.URL(p.Link); link != "" {
		b.WriteString("- **Link:** [" + sanitize.InlineText(p.Link) + "](" + link + ")\n")
	}
	if p.maintainers.Size() > 0 {
		var ms []string
		p.maintainers.Iterate("", "", func(k string, _ any) bool {
			ms = append(ms, userLink(address(k)))
			return false
		})
		b.WriteString("- **Maintainers:** " + strings.Join(ms, ", ") + "\n")
	}
	b.WriteString("- **Releases:** " + strconv.Itoa(p.releases.Size()) +
		" · **Followers:** " + strconv.Itoa(p.followers) +
		" · **Cheers:** " + strconv.Itoa(p.cheers) + "\n")
	b.WriteString("- **Since:** " + p.Created.UTC().Format("2006-01-02") + "\n\n")

	b.WriteString("[⭐ Follow](" + txlink.Call("Follow", "slug", p.Slug) + ") · ")
	b.WriteString("[Unfollow](" + txlink.Call("Unfollow", "slug", p.Slug) + ") · ")
	b.WriteString("[🚀 Ship a release](" + txlink.Call("Ship", "slug", p.Slug) + ") *(owner or maintainers)*\n\n")

	b.WriteString(renderHeatmap(p.days, now, "Releases per day for "+p.Slug) + "\n\n")

	// Releases, newest first, paginated.
	total := p.releases.Size()
	page := 1
	if v, err := strconv.Atoi(req.Query.Get("page")); err == nil && v > 1 {
		page = v
	}
	pages := (total + projectPageSize - 1) / projectPageSize
	if pages == 0 {
		pages = 1
	}
	if page > pages {
		page = pages
	}

	b.WriteString("## Releases\n\n")
	if total == 0 {
		b.WriteString("*Nothing shipped yet.*\n")
	}
	p.releases.ReverseIterateByOffset((page-1)*projectPageSize, projectPageSize, func(_ string, v any) bool {
		b.WriteString(releaseBlock(p, v.(*Release), now, true))
		return false
	})
	if pages > 1 {
		var nav []string
		if page > 1 {
			nav = append(nav, "[← Newer]("+basePath+":p/"+p.Slug+"?page="+strconv.Itoa(page-1)+")")
		}
		nav = append(nav, "Page "+strconv.Itoa(page)+" of "+strconv.Itoa(pages))
		if page < pages {
			nav = append(nav, "[Older →]("+basePath+":p/"+p.Slug+"?page="+strconv.Itoa(page+1)+")")
		}
		b.WriteString(strings.Join(nav, " · ") + "\n")
	}

	res.Write(b.String())
}

func renderRelease(res *mux.ResponseWriter, req *mux.Request) {
	p, ok := projects.Get(req.GetVar("slug")).(*Project)
	if !ok {
		res.Write("# Project not found\n\n[Back to Shiplog](" + basePath + ")\n")
		return
	}
	n, err := strconv.Atoi(req.GetVar("n"))
	r := p.release(n)
	if err != nil || r == nil {
		res.Write("# Release not found\n\n[Back to " + sanitize.InlineText(p.Name) + "](" + basePath + ":p/" + p.Slug + ")\n")
		return
	}
	var b strings.Builder
	b.WriteString("[← " + sanitize.InlineText(p.Name) + "](" + basePath + ":p/" + p.Slug + ")\n\n")
	b.WriteString(releaseBlock(p, r, time.Now(), false))
	b.WriteString("Block height " + strconv.FormatInt(r.Height, 10) + " · release #" + strconv.Itoa(r.N) + " of " + p.Slug + "\n")
	res.Write(b.String())
}

func renderUser(res *mux.ResponseWriter, req *mux.Request) {
	addr := address(req.GetVar("addr"))
	if !addr.IsValid() {
		res.Write("# Invalid address\n\n[Back to Shiplog](" + basePath + ")\n")
		return
	}
	now := time.Now()
	var b strings.Builder
	b.WriteString("[← Shiplog](" + basePath + ")\n\n")
	b.WriteString("# Builder " + shortAddr(addr) + "\n\n")
	b.WriteString("`" + addr.String() + "`\n\n")

	// Projects owned.
	b.WriteString("## Projects\n\n")
	prefix := addr.String() + "/"
	owned := 0
	byOwner.Iterate(prefix, prefix+"~", func(k string, _ any) bool {
		p := mustProject(strings.TrimPrefix(k, prefix))
		b.WriteString("- " + projectLink(p.Slug, p.Name) + realmBadge(p.RealmPath) +
			" · " + plural(p.releases.Size(), "release") + "\n")
		owned++
		return false
	})
	if owned == 0 {
		b.WriteString("*No projects yet.*\n")
	}

	// Feed of followed projects.
	var followed []*Project
	follows.Iterate(prefix, prefix+"~", func(k string, _ any) bool {
		followed = append(followed, mustProject(strings.TrimPrefix(k, prefix)))
		return false
	})
	b.WriteString("\n## Following (" + strconv.Itoa(len(followed)) + ")\n\n")
	if len(followed) == 0 {
		b.WriteString("*Not following anything yet. Open a project and click ⭐ Follow.*\n")
		res.Write(b.String())
		return
	}
	var names []string
	for _, p := range followed {
		names = append(names, projectLink(p.Slug, p.Name))
	}
	b.WriteString(strings.Join(names, " · ") + "\n\n")

	// Take the newest few releases of each followed project, then merge.
	var items byNewest
	for _, p := range followed {
		p.releases.ReverseIterateByOffset(0, 5, func(_ string, v any) bool {
			items = append(items, feedItem{p, v.(*Release)})
			return false
		})
	}
	sort.Sort(items)
	if len(items) > userFeedSize {
		items = items[:userFeedSize]
	}
	b.WriteString("### Your feed\n\n")
	if len(items) == 0 {
		b.WriteString("*The projects you follow haven't shipped yet.*\n")
	}
	for _, it := range items {
		b.WriteString(releaseLine(it.p, it.r, now))
	}
	res.Write(b.String())
}

func renderAbout(res *mux.ResponseWriter, req *mux.Request) {
	var b strings.Builder
	b.WriteString("[← Shiplog](" + basePath + ")\n\n")
	b.WriteString("# How Shiplog works\n\n")
	b.WriteString("Shiplog is a changelog that lives on-chain. Every release is a transaction, so its time, author and contents are public and permanent.\n\n")
	b.WriteString("## For builders\n\n")
	b.WriteString("1. [Register](" + txlink.Call("Register") + ") a project: a short slug (`my-app`), a name, a one-line tagline and a link.\n")
	b.WriteString("2. [Ship](" + txlink.Call("Ship") + ") a release whenever you push an update: a version, a title and notes. Markdown works in notes.\n")
	b.WriteString("3. Share your project page. People can ⭐ follow it and 👏 cheer releases.\n")
	b.WriteString("4. Ship at least once a week to keep your 🔥 streak alive.\n\n")
	b.WriteString("Add teammates (or your realm) with [AddMaintainer](" + txlink.Call("AddMaintainer") + ").\n\n")
	b.WriteString("## For realms: ship from code\n\n")
	b.WriteString("Import Shiplog and call it from your realm. Projects registered by a realm belong to that realm, ")
	b.WriteString("so only its code can post to them, and every post is marked 🤖 realm-verified.\n\n")
	b.WriteString("```go\n")
	b.WriteString("import \"gno.land" + basePath + "\"\n\n")
	b.WriteString("func init(cur realm) {\n")
	b.WriteString("\tshiplog.Register(cross(cur), \"my-app\", \"My App\", \"What it does\", \"https://github.com/me/my-app\")\n")
	b.WriteString("\tshiplog.Ship(cross(cur), \"my-app\", \"v1.0.0\", \"Deployed\", \"First version is live.\")\n")
	b.WriteString("}\n")
	b.WriteString("```\n\n")
	b.WriteString("Other realms can read Shiplog too: `GetProject`, `LatestRelease`, `IsFollowing` and `HasCheered` return plain copies.\n\n")
	b.WriteString("## Your page\n\n")
	b.WriteString("Your projects and a feed of everything you follow are at `" + basePath + ":u/<your address>`.\n")
	res.Write(b.String())
}

// ---- Fragments ----

// releaseLine is a one-line summary for feeds.
func releaseLine(p *Project, r *Release, now time.Time) string {
	return "- **" + projectLink(p.Slug, p.Name) + "** " +
		"[" + sanitize.InlineText(r.Version) + " — " + sanitize.InlineText(r.Title) + "](" + releaseURL(p.Slug, r.N) + ")" +
		authorBadge(r) + " · " + ago(r.At, now) + cheerCount(r.Cheers) + "\n"
}

// releaseBlock is a full release with notes.
func releaseBlock(p *Project, r *Release, now time.Time, linkTitle bool) string {
	var b strings.Builder
	title := sanitize.InlineText(r.Version) + " — " + sanitize.InlineText(r.Title)
	if linkTitle {
		title = "[" + title + "](" + releaseURL(p.Slug, r.N) + ")"
	}
	b.WriteString("### " + title + "\n\n")
	b.WriteString(r.At.UTC().Format("2006-01-02 15:04 UTC") + " (" + ago(r.At, now) + ") · by " + authorText(r))
	b.WriteString(" · 👏 " + strconv.Itoa(r.Cheers) +
		" · [Cheer](" + txlink.Call("Cheer", "slug", p.Slug, "n", strconv.Itoa(r.N)) + ")\n\n")
	if r.Notes != "" {
		// Escape "<" too, so raw HTML stays text even on a gnoweb that renders it.
		b.WriteString(sanitize.BlockquoteRich(strings.ReplaceAll(r.Notes, "<", "\\<")) + "\n\n")
	}
	return b.String()
}

func projectLink(slug, name string) string {
	return "[" + sanitize.InlineText(name) + "](" + basePath + ":p/" + slug + ")"
}

func releaseURL(slug string, n int) string {
	return basePath + ":p/" + slug + "/" + strconv.Itoa(n)
}

func userLink(addr address) string {
	return "[" + shortAddr(addr) + "](" + basePath + ":u/" + addr.String() + ")"
}

func shortAddr(addr address) string {
	s := addr.String()
	if len(s) <= 14 {
		return s
	}
	return s[:8] + "…" + s[len(s)-4:]
}

func realmLink(path string) string {
	return "[" + strings.TrimPrefix(path, "gno.land") + "](" + strings.TrimPrefix(path, "gno.land") + ")"
}

func ownerText(p *Project) string {
	if p.RealmPath != "" {
		return "🤖 realm " + realmLink(p.RealmPath)
	}
	return userLink(p.Owner)
}

func authorText(r *Release) string {
	if r.RealmPath != "" {
		return "🤖 " + realmLink(r.RealmPath)
	}
	return userLink(r.Author)
}

func authorBadge(r *Release) string {
	if r.RealmPath != "" {
		return " 🤖"
	}
	return ""
}

func realmBadge(path string) string {
	if path != "" {
		return " 🤖"
	}
	return ""
}

func cheerCount(n int) string {
	if n == 0 {
		return ""
	}
	return " · 👏 " + strconv.Itoa(n)
}

func streakText(weeks int) string {
	return plural(weeks, "week")
}

// plural writes "1 release", "2 releases".
func plural(n int, noun string) string {
	if n == 1 {
		return "1 " + noun
	}
	return strconv.Itoa(n) + " " + noun + "s"
}

// bold makes "3 projects" into "**3** projects".
func bold(s string) string {
	i := strings.Index(s, " ")
	return "**" + s[:i] + "**" + s[i:]
}

func ago(t, now time.Time) string {
	d := now.Sub(t)
	switch {
	case d < time.Minute:
		return "just now"
	case d < time.Hour:
		return strconv.Itoa(int(d/time.Minute)) + "m ago"
	case d < 24*time.Hour:
		return strconv.Itoa(int(d/time.Hour)) + "h ago"
	case d < 60*24*time.Hour:
		return strconv.Itoa(int(d/(24*time.Hour))) + "d ago"
	default:
		return t.UTC().Format("2006-01-02")
	}
}

// leaderboard ranks projects by weekly streak, then releases, then followers.
func leaderboard() []ProjectInfo {
	var all byStreak
	projects.IterateByOffset(0, maxScan, func(_ string, v any) bool {
		all = append(all, v.(*Project).info())
		return false
	})
	sort.Sort(all)
	if len(all) > homeBoardSize {
		all = all[:homeBoardSize]
	}
	return []ProjectInfo(all)
}

// byStreak sorts the leaderboard: weekly streak, then releases, then followers.
type byStreak []ProjectInfo

func (s byStreak) Len() int      { return len(s) }
func (s byStreak) Swap(i, j int) { s[i], s[j] = s[j], s[i] }
func (s byStreak) Less(i, j int) bool {
	a, b := s[i], s[j]
	if a.WeekStreak != b.WeekStreak {
		return a.WeekStreak > b.WeekStreak
	}
	if a.Releases != b.Releases {
		return a.Releases > b.Releases
	}
	if a.Followers != b.Followers {
		return a.Followers > b.Followers
	}
	return a.Slug < b.Slug
}

// feedItem is a release with its project, for merging feeds.
type feedItem struct {
	p *Project
	r *Release
}

// byNewest sorts feed items, newest first.
type byNewest []feedItem

func (s byNewest) Len() int      { return len(s) }
func (s byNewest) Swap(i, j int) { s[i], s[j] = s[j], s[i] }
func (s byNewest) Less(i, j int) bool {
	if s[i].r.Height != s[j].r.Height {
		return s[i].r.Height > s[j].r.Height
	}
	return s[i].r.At.After(s[j].r.At)
}
