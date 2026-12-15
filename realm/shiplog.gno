// Package shiplog is a public, on-chain changelog for everything built on
// Gno.land.
//
// A project is a named log of releases. Anyone can register a project and
// post releases to it ("ship"), follow other projects, and cheer releases.
// Each project page shows a shipping heatmap and its weekly streak.
//
// Realms can use Shiplog directly. When a realm calls Register, the project
// belongs to that realm, and only that realm's code can post to it. Its
// releases get a "realm-verified" badge: the update came from the code
// itself, not from someone claiming to speak for it. One line in a realm's
// init() is enough for every new deployment to announce itself:
//
//	shiplog.Register(cross(cur), "myapp", "My App", "What it does", "https://...")
//	shiplog.Ship(cross(cur), "myapp", "v1.0.0", "First release", "Notes...")
package shiplog

import (
	"chain"
	"chain/runtime"
	"strconv"
	"strings"
	"time"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/seqid/v0"
)

// Limits on user input. They keep storage and rendering costs bounded.
const (
	maxSlugLen     = 32
	minSlugLen     = 3
	maxNameLen     = 48
	maxTaglineLen  = 140
	maxLinkLen     = 200
	maxVersionLen  = 24
	maxTitleLen    = 100
	maxNotesLen    = 1500
	maxMaintainers = 10
	maxFollows     = 200
)

// Release is one shipped update of a project.
type Release struct {
	N         int     // 1-based number within the project
	Version   string  // e.g. "v1.2.0"
	Title     string  // one-line summary
	Notes     string  // longer description (markdown, sanitized on render)
	Author    address // who posted it (user or realm address)
	RealmPath string  // set when the release was posted by realm code
	At        time.Time
	Height    int64
	Cheers    int
}

// Project is a named log of releases.
type Project struct {
	Slug      string
	Name      string
	Tagline   string
	Link      string
	Owner     address
	RealmPath string // set when the owner is a realm: posts come from its code
	Created   time.Time

	maintainers *avl.Tree // address string -> true
	releases    *avl.Tree // padded release number -> *Release
	days        *avl.Tree // padded unix day -> int (releases that day)
	followers   int
	cheers      int
}

// feedEntry points at a release from the global feed.
type feedEntry struct {
	slug string
	n    int
}

var (
	projects  = avl.NewTree() // slug -> *Project
	byOwner   = avl.NewTree() // "owner/slug" -> true
	follows   = avl.NewTree() // "follower/slug" -> true
	cheered   = avl.NewTree() // "slug/n/address" -> true
	feed      = avl.NewTree() // seqid -> feedEntry (all releases, oldest first)
	globalDay = avl.NewTree() // padded unix day -> int (all projects)
	builders  = avl.NewTree() // address -> int (releases shipped by that address)
	feedID    seqid.ID

	totalCheers int
)

// ---- Public API: projects ----

// Register creates a project owned by the caller.
//
// When the caller is a realm (a cross-call from code), the project belongs to
// that realm and its releases are marked realm-verified.
func Register(cur realm, slug, name, tagline, link string) {
	caller := cur.Previous()
	slug = strings.TrimSpace(slug)
	mustValidSlug(slug)
	if projects.Has(slug) {
		panic("shiplog: project " + slug + " already exists")
	}
	name = mustText("name", name, 1, maxNameLen)
	tagline = mustText("tagline", tagline, 0, maxTaglineLen)
	link = mustLink(link)

	p := &Project{
		Slug:        slug,
		Name:        name,
		Tagline:     tagline,
		Link:        link,
		Owner:       caller.Address(),
		RealmPath:   realmPathOf(caller.IsUser(), caller.PkgPath()),
		Created:     time.Now(),
		maintainers: avl.NewTree(),
		releases:    avl.NewTree(),
		days:        avl.NewTree(),
	}
	projects.Set(slug, p)
	byOwner.Set(p.Owner.String()+"/"+slug, true)
	if !builders.Has(p.Owner.String()) {
		builders.Set(p.Owner.String(), 0)
	}

	chain.Emit("ProjectRegistered", "slug", slug, "owner", p.Owner.String(), "realm", p.RealmPath)
}

// UpdateProject changes a project's name, tagline and link. Owner only.
func UpdateProject(cur realm, slug, name, tagline, link string) {
	p := mustOwned(slug, cur.Previous().Address())
	p.Name = mustText("name", name, 1, maxNameLen)
	p.Tagline = mustText("tagline", tagline, 0, maxTaglineLen)
	p.Link = mustLink(link)
	chain.Emit("ProjectUpdated", "slug", slug)
}

// AddMaintainer lets another address post releases to a project. The
// address can be a person or a realm, so a user-owned project can also take
// automated posts from the project's own realm. Owner only.
func AddMaintainer(cur realm, slug string, addr address) {
	p := mustOwned(slug, cur.Previous().Address())
	if !addr.IsValid() {
		panic("shiplog: invalid address")
	}
	if addr == p.Owner || p.maintainers.Has(addr.String()) {
		return
	}
	if p.maintainers.Size() >= maxMaintainers {
		panic("shiplog: too many maintainers")
	}
	p.maintainers.Set(addr.String(), true)
	chain.Emit("MaintainerAdded", "slug", slug, "addr", addr.String())
}

// RemoveMaintainer revokes posting rights. Owner only.
func RemoveMaintainer(cur realm, slug string, addr address) {
	p := mustOwned(slug, cur.Previous().Address())
	if _, removed := p.maintainers.Remove(addr.String()); removed {
		chain.Emit("MaintainerRemoved", "slug", slug, "addr", addr.String())
	}
}

// TransferOwnership hands a project to a new owner. Owner only.
func TransferOwnership(cur realm, slug string, newOwner address) {
	p := mustOwned(slug, cur.Previous().Address())
	if !newOwner.IsValid() {
		panic("shiplog: invalid address")
	}
	byOwner.Remove(p.Owner.String() + "/" + slug)
	old := p.Owner
	p.Owner = newOwner
	p.RealmPath = "" // a realm path can only be claimed by the realm itself
	p.maintainers.Remove(newOwner.String())
	byOwner.Set(newOwner.String()+"/"+slug, true)
	chain.Emit("OwnershipTransferred", "slug", slug, "from", old.String(), "to", newOwner.String())
}

// ---- Public API: releases ----

// Ship posts a new release to a project. Owner or maintainers only.
// It returns the release number.
func Ship(cur realm, slug, version, title, notes string) int {
	caller := cur.Previous()
	p := mustProject(slug)
	addr := caller.Address()
	if addr != p.Owner && !p.maintainers.Has(addr.String()) {
		panic("shiplog: only the owner or a maintainer can ship to " + slug)
	}

	version = strings.TrimSpace(version)
	if version == "" || len(version) > maxVersionLen || strings.ContainsAny(version, " \t\r\n") {
		panic("shiplog: version must be 1-" + strconv.Itoa(maxVersionLen) + " characters, no spaces")
	}
	title = mustText("title", title, 1, maxTitleLen)
	if len(notes) > maxNotesLen {
		panic("shiplog: notes must be at most " + strconv.Itoa(maxNotesLen) + " bytes")
	}

	now := time.Now()
	n := p.releases.Size() + 1
	r := &Release{
		N:         n,
		Version:   version,
		Title:     title,
		Notes:     strings.TrimSpace(notes),
		Author:    addr,
		RealmPath: realmPathOf(caller.IsUser(), caller.PkgPath()),
		At:        now,
		Height:    runtime.ChainHeight(),
	}
	p.releases.Set(padInt(n), r)

	day := padInt(int(now.Unix() / 86400))
	bump(p.days, day)
	bump(globalDay, day)
	bump(builders, addr.String())
	feed.Set(feedID.Next().String(), feedEntry{slug: slug, n: n})

	chain.Emit("Shipped",
		"slug", slug,
		"n", strconv.Itoa(n),
		"version", version,
		"author", addr.String(),
		"realm", r.RealmPath,
	)
	return n
}

// ---- Public API: social ----

// Cheer adds the caller's cheer to a release. One cheer per address per
// release; cheering your own release is allowed but not counted twice.
func Cheer(cur realm, slug string, n int) {
	addr := cur.Previous().Address()
	p := mustProject(slug)
	r := mustRelease(p, n)
	key := slug + "/" + strconv.Itoa(n) + "/" + addr.String()
	if cheered.Has(key) {
		panic("shiplog: you already cheered this release")
	}
	cheered.Set(key, true)
	r.Cheers++
	p.cheers++
	totalCheers++
	chain.Emit("Cheered", "slug", slug, "n", strconv.Itoa(n), "by", addr.String())
}

// Follow adds a project to the caller's feed at /u/{address}.
func Follow(cur realm, slug string) {
	addr := cur.Previous().Address()
	p := mustProject(slug)
	key := addr.String() + "/" + slug
	if follows.Has(key) {
		return
	}
	if countFollows(addr) >= maxFollows {
		panic("shiplog: following too many projects")
	}
	follows.Set(key, true)
	p.followers++
	chain.Emit("Followed", "slug", slug, "by", addr.String())
}

// Unfollow removes a project from the caller's feed.
func Unfollow(cur realm, slug string) {
	addr := cur.Previous().Address()
	p := mustProject(slug)
	if _, removed := follows.Remove(addr.String() + "/" + slug); removed {
		p.followers--
		chain.Emit("Unfollowed", "slug", slug, "by", addr.String())
	}
}

// ---- Read-only API (for other realms and clients) ----

// ProjectInfo is a read-only copy of a project's public fields.
type ProjectInfo struct {
	Slug, Name, Tagline, Link, RealmPath string
	Owner                                address
	Releases, Followers, Cheers          int
	WeekStreak                           int
	LastShipped                          time.Time
}

// GetProject returns a copy of a project's info.
func GetProject(slug string) (ProjectInfo, bool) {
	p, ok := projects.Get(slug).(*Project)
	if !ok {
		return ProjectInfo{}, false
	}
	return p.info(), true
}

// LatestRelease returns a copy of a project's newest release.
func LatestRelease(slug string) (Release, bool) {
	p, ok := projects.Get(slug).(*Project)
	if !ok || p.releases.Size() == 0 {
		return Release{}, false
	}
	return *p.release(p.releases.Size()), true
}

// IsFollowing reports whether addr follows a project.
func IsFollowing(addr address, slug string) bool {
	return follows.Has(addr.String() + "/" + slug)
}

// ShippedBy returns how many releases an address has posted.
func ShippedBy(addr address) int {
	n, _ := builders.Get(addr.String()).(int)
	return n
}

// HasCheered reports whether addr cheered a release.
func HasCheered(addr address, slug string, n int) bool {
	return cheered.Has(slug + "/" + strconv.Itoa(n) + "/" + addr.String())
}

// ---- Project helpers ----

func (p *Project) info() ProjectInfo {
	pi := ProjectInfo{
		Slug: p.Slug, Name: p.Name, Tagline: p.Tagline, Link: p.Link,
		RealmPath: p.RealmPath, Owner: p.Owner,
		Releases: p.releases.Size(), Followers: p.followers, Cheers: p.cheers,
		WeekStreak: p.weekStreak(time.Now()),
	}
	if pi.Releases > 0 {
		pi.LastShipped = p.release(pi.Releases).At
	}
	return pi
}

func (p *Project) release(n int) *Release {
	r, _ := p.releases.Get(padInt(n)).(*Release)
	return r
}

func (p *Project) isMaintainer(addr address) bool {
	return p.maintainers.Has(addr.String())
}

// weekStreak counts consecutive weeks with at least one release, ending at
// the current week. If nothing shipped yet this week, the streak still counts
// from last week, so it doesn't drop to zero until a full week is missed.
func (p *Project) weekStreak(now time.Time) int {
	week := weekOf(now.Unix() / 86400)
	if !p.shippedInWeek(week) {
		week--
	}
	streak := 0
	for p.shippedInWeek(week) {
		streak++
		week--
	}
	return streak
}

func (p *Project) shippedInWeek(week int64) bool {
	// Weeks start on Monday. Unix day 4 (1970-01-05) was a Monday.
	start := week*7 + 4
	found := false
	p.days.Iterate(padInt(int(start)), padInt(int(start+7)), func(_ string, _ any) bool {
		found = true
		return true
	})
	return found
}

func weekOf(day int64) int64 {
	return (day - 4) / 7
}

// ---- Validation helpers ----

func mustProject(slug string) *Project {
	p, ok := projects.Get(slug).(*Project)
	if !ok {
		panic("shiplog: unknown project " + slug)
	}
	return p
}

func mustOwned(slug string, caller address) *Project {
	p := mustProject(slug)
	if p.Owner != caller {
		panic("shiplog: only the owner can do this")
	}
	return p
}

func mustRelease(p *Project, n int) *Release {
	r := p.release(n)
	if r == nil {
		panic("shiplog: unknown release " + strconv.Itoa(n))
	}
	return r
}

func mustValidSlug(slug string) {
	if len(slug) < minSlugLen || len(slug) > maxSlugLen {
		panic("shiplog: slug must be 3-32 characters")
	}
	for i, c := range slug {
		switch {
		case c >= 'a' && c <= 'z':
		case (c >= '0' && c <= '9') || c == '-':
			if i == 0 {
				panic("shiplog: slug must start with a letter")
			}
		default:
			panic("shiplog: slug can use only a-z, 0-9 and -")
		}
	}
	if strings.HasSuffix(slug, "-") || strings.Contains(slug, "--") {
		panic("shiplog: slug cannot end with - or contain --")
	}
}

func mustText(field, s string, min, max int) string {
	s = strings.TrimSpace(s)
	if len(s) < min || len(s) > max {
		panic("shiplog: " + field + " must be " + strconv.Itoa(min) + "-" + strconv.Itoa(max) + " bytes")
	}
	if strings.ContainsAny(s, "\r\n") {
		panic("shiplog: " + field + " must be a single line")
	}
	return s
}

func mustLink(link string) string {
	link = strings.TrimSpace(link)
	if link == "" {
		return ""
	}
	if len(link) > maxLinkLen {
		panic("shiplog: link is too long")
	}
	if !strings.HasPrefix(link, "https://") && !strings.HasPrefix(link, "http://") {
		panic("shiplog: link must start with https://")
	}
	if strings.ContainsAny(link, " \t\r\n<>\"") {
		panic("shiplog: link contains invalid characters")
	}
	return link
}

// realmPathOf returns the caller's package path when the caller is deployed
// realm code, and "" for people (including `gnokey maketx run` scripts).
func realmPathOf(isUser bool, pkgPath string) string {
	if isUser {
		return ""
	}
	return pkgPath
}

func countFollows(addr address) int {
	prefix := addr.String() + "/"
	n := 0
	follows.Iterate(prefix, prefix+"~", func(_ string, _ any) bool {
		n++
		return false
	})
	return n
}

func bump(t *avl.Tree, key string) {
	n, _ := t.Get(key).(int)
	t.Set(key, n+1)
}

// padInt makes integer keys sort correctly in an avl.Tree.
func padInt(n int) string {
	s := strconv.Itoa(n)
	if len(s) >= 10 {
		return s
	}
	return strings.Repeat("0", 10-len(s)) + s
}
