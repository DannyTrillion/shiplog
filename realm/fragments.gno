package shiplog

import (
	"sort"
	"strconv"
	"strings"
	"time"

	"gno.land/p/moul/txlink/v0"
	"gno.land/p/nt/markdown/sanitize/v0"
)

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
		return "<gno-icon name=\"shield-check\" /> realm " + realmLink(p.RealmPath)
	}
	return userLink(p.Owner)
}

func authorText(r *Release) string {
	if r.RealmPath != "" {
		return "<gno-icon name=\"shield-check\" /> " + realmLink(r.RealmPath)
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
		return " <gno-icon name=\"shield-check\" label=\"realm-verified\" />"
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

// ---- Components ----

// cardOpts controls what a release card shows.
type cardOpts struct {
	showProject bool // name the project (feeds)
	notes       bool // include the release notes
	heading     bool // title as a heading, so it shows in the page outline
}

// releaseCard draws one release as a framed card.
func releaseCard(p *Project, r *Release, now time.Time, o cardOpts) string {
	var b strings.Builder
	b.WriteString("<gno-frame>\n\n")

	top := sanitize.InlineCode(r.Version)
	if o.showProject {
		top = "**" + projectLink(p.Slug, p.Name) + "**" + realmBadge(r.RealmPath) + " &nbsp;" + top
	}
	b.WriteString(top + "\n\n")

	title := "[" + sanitize.InlineText(r.Title) + "](" + releaseURL(p.Slug, r.N) + ")"
	if o.heading {
		b.WriteString("### " + title + "\n\n")
	} else {
		b.WriteString("**" + title + "**\n\n")
	}

	b.WriteString("<gno-icon name=\"clock\" /> " + ago(r.At, now) + " &nbsp;·&nbsp; " + authorText(r) + "\n\n")
	if o.notes && r.Notes != "" {
		// Escape "<" too, so raw HTML stays text even on a gnoweb that renders it.
		b.WriteString(sanitize.BlockquoteRich(strings.ReplaceAll(r.Notes, "<", "\\<")) + "\n\n")
	}
	b.WriteString(button(txlink.Call("Cheer", "slug", p.Slug, "n", strconv.Itoa(r.N)), "👏 Cheer · "+strconv.Itoa(r.Cheers), "outline") + "\n\n")
	b.WriteString("</gno-frame>\n\n")
	return b.String()
}

// projectCard draws a project summary as a framed card.
func projectCard(p *Project, now time.Time) string {
	var b strings.Builder
	b.WriteString("<gno-frame>\n\n")
	b.WriteString("**" + projectLink(p.Slug, p.Name) + "**" + realmBadge(p.RealmPath) + "\n\n")
	if p.Tagline != "" {
		b.WriteString(sanitize.InlineText(p.Tagline) + "\n\n")
	}
	line := plural(p.releases.Size(), "release") + " · " + plural(p.followers, "follower")
	if s := p.weekStreak(now); s > 0 {
		line += " · <gno-icon name=\"flame\" /> " + streakText(s)
	}
	b.WriteString(line + "\n\n")
	b.WriteString("</gno-frame>\n\n")
	return b.String()
}

// grid lays cards out in rows of n columns.
func grid(cards []string, n int) string {
	var b strings.Builder
	for i := 0; i < len(cards); i += n {
		end := i + n
		if end > len(cards) {
			end = len(cards)
		}
		if end-i == 1 {
			b.WriteString(cards[i])
			continue
		}
		b.WriteString("<gno-columns>\n")
		for j := i; j < end; j++ {
			if j > i {
				b.WriteString("<gno-columns-sep>\n")
			}
			b.WriteString(cards[j])
		}
		b.WriteString("</gno-columns>\n\n")
	}
	return b.String()
}

// button renders a gnoweb button. Labels and hrefs come from Shiplog or are
// validated links, so they never contain quotes.
func button(href, label, variant string) string {
	v := ""
	if variant != "" {
		v = " variant=\"" + variant + "\""
	}
	return "<gno-button href=\"" + href + "\" label=\"" + label + "\"" + v + " />"
}

func rankText(i int) string {
	switch i {
	case 0:
		return "🥇"
	case 1:
		return "🥈"
	case 2:
		return "🥉"
	}
	return strconv.Itoa(i + 1)
}

func notFound(title, msg string) string {
	return "# " + title + "\n\n" + msg + "\n\n" + button(basePath, "Back to Shiplog", "outline") + "\n"
}

func latestText(p *Project) string {
	n := p.releases.Size()
	if n == 0 {
		return "nothing yet"
	}
	return sanitize.InlineCode(p.release(n).Version)
}
