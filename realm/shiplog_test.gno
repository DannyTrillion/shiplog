package shiplog

import (
	"strings"
	"testing"
	"time"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/p/nt/urequire/v0"
)

var (
	alice = testutils.TestAddress("alice")
	bob   = testutils.TestAddress("bob")
	carol = testutils.TestAddress("carol")
)

func TestRegisterAndShip(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	Register(cross(cur), "tavern-app", "Tavern App", "A test app", "https://example.com/tavern")

	pi, ok := GetProject("tavern-app")
	urequire.True(t, ok)
	uassert.Equal(t, "Tavern App", pi.Name)
	uassert.Equal(t, alice, pi.Owner)
	uassert.Equal(t, "", pi.RealmPath)
	uassert.Equal(t, 0, pi.Releases)

	n := Ship(cross(cur), "tavern-app", "v0.1.0", "First release", "Hello **world**\n\n- one\n- two")
	uassert.Equal(t, 1, n)
	n = Ship(cross(cur), "tavern-app", "v0.2.0", "Second release", "")
	uassert.Equal(t, 2, n)

	r, ok := LatestRelease("tavern-app")
	urequire.True(t, ok)
	uassert.Equal(t, "v0.2.0", r.Version)
	uassert.Equal(t, alice, r.Author)

	pi, _ = GetProject("tavern-app")
	uassert.Equal(t, 2, pi.Releases)
	uassert.Equal(t, 1, pi.WeekStreak)

	// Duplicate slug.
	uassert.AbortsContains(t, cur, "already exists", func(cur realm) {
		Register(cur, "tavern-app", "Again", "", "")
	})
}

func TestValidation(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	bad := []string{"ab", "Upper", "1abc", "has space", "trailing-", "dou--ble", "this-slug-is-way-too-long-to-be-ok"}
	for _, slug := range bad {
		s := slug
		uassert.AbortsContains(t, cur, "slug", func(cur realm) {
			Register(cur, s, "Name", "", "")
		}, "slug "+s)
	}
	uassert.AbortsContains(t, cur, "link must start", func(cur realm) {
		Register(cur, "linky", "Name", "", "javascript:alert(1)")
	})
	uassert.AbortsContains(t, cur, "name must be", func(cur realm) {
		Register(cur, "noname", "", "", "")
	})
	uassert.AbortsContains(t, cur, "single line", func(cur realm) {
		Register(cur, "multiline", "Two\nlines", "", "")
	})

	Register(cross(cur), "valid-one", "Valid", "", "")
	uassert.AbortsContains(t, cur, "version must be", func(cur realm) {
		Ship(cur, "valid-one", "v 1", "Title", "")
	})
	uassert.AbortsContains(t, cur, "title must be", func(cur realm) {
		Ship(cur, "valid-one", "v1", "", "")
	})
	uassert.AbortsContains(t, cur, "notes must be", func(cur realm) {
		Ship(cur, "valid-one", "v1", "Title", strings.Repeat("x", maxNotesLen+1))
	})
	uassert.AbortsContains(t, cur, "unknown project", func(cur realm) {
		Ship(cur, "nope-nope", "v1", "Title", "")
	})
}

func TestPermissions(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	Register(cross(cur), "team-app", "Team App", "", "")

	// Bob can't ship or manage until he's a maintainer.
	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsContains(t, cur, "only the owner or a maintainer", func(cur realm) {
		Ship(cur, "team-app", "v1", "Sneaky", "")
	})
	uassert.AbortsContains(t, cur, "only the owner", func(cur realm) {
		AddMaintainer(cur, "team-app", bob)
	})

	testing.SetRealm(testing.NewUserRealm(alice))
	AddMaintainer(cross(cur), "team-app", bob)

	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.Equal(t, 1, Ship(cross(cur), "team-app", "v1", "Bob ships", ""))
	// Maintainers can't manage the project.
	uassert.AbortsContains(t, cur, "only the owner", func(cur realm) {
		UpdateProject(cur, "team-app", "Hijacked", "", "")
	})

	testing.SetRealm(testing.NewUserRealm(alice))
	RemoveMaintainer(cross(cur), "team-app", bob)
	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsContains(t, cur, "only the owner or a maintainer", func(cur realm) {
		Ship(cur, "team-app", "v2", "Not anymore", "")
	})

	// Transfer to carol: alice loses control.
	testing.SetRealm(testing.NewUserRealm(alice))
	TransferOwnership(cross(cur), "team-app", carol)
	pi, _ := GetProject("team-app")
	uassert.Equal(t, carol, pi.Owner)
	uassert.AbortsContains(t, cur, "only the owner", func(cur realm) {
		UpdateProject(cur, "team-app", "Mine", "", "")
	})
	testing.SetRealm(testing.NewUserRealm(carol))
	UpdateProject(cross(cur), "team-app", "Carol's App", "Now Carol's", "")
	pi, _ = GetProject("team-app")
	uassert.Equal(t, "Carol's App", pi.Name)
}

func TestRealmOwnedProject(cur realm, t *testing.T) {
	const botPath = "gno.land/r/demo/shipbot"
	testing.SetRealm(testing.NewCodeRealm(botPath))
	Register(cross(cur), "shipbot", "Ship Bot", "Posts from code", "")
	Ship(cross(cur), "shipbot", "v1.0.0", "Deployed", "Announced by the realm itself.")

	pi, ok := GetProject("shipbot")
	urequire.True(t, ok)
	uassert.Equal(t, botPath, pi.RealmPath)
	r, _ := LatestRelease("shipbot")
	uassert.Equal(t, botPath, r.RealmPath)

	// A person can't post to a realm-owned project.
	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsContains(t, cur, "only the owner or a maintainer", func(cur realm) {
		Ship(cur, "shipbot", "v9", "Fake", "")
	})

	out := Render("p/shipbot")
	uassert.True(t, strings.Contains(out, "Realm-verified"), "badge")
	uassert.True(t, strings.Contains(out, "/r/demo/shipbot"), "realm link")
}

func TestCheerAndFollow(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	Register(cross(cur), "cheery", "Cheery", "", "")
	Ship(cross(cur), "cheery", "v1", "One", "")

	testing.SetRealm(testing.NewUserRealm(bob))
	Cheer(cross(cur), "cheery", 1)
	uassert.True(t, HasCheered(bob, "cheery", 1))
	uassert.AbortsContains(t, cur, "already cheered", func(cur realm) {
		Cheer(cur, "cheery", 1)
	})
	uassert.AbortsContains(t, cur, "unknown release", func(cur realm) {
		Cheer(cur, "cheery", 2)
	})

	Follow(cross(cur), "cheery")
	Follow(cross(cur), "cheery") // no-op
	uassert.True(t, IsFollowing(bob, "cheery"))
	pi, _ := GetProject("cheery")
	uassert.Equal(t, 1, pi.Followers)
	uassert.Equal(t, 1, pi.Cheers)

	feedPage := Render("u/" + bob.String())
	uassert.True(t, strings.Contains(feedPage, "Following (1)"), "following count")
	uassert.True(t, strings.Contains(feedPage, "One"), "feed entry")

	Unfollow(cross(cur), "cheery")
	Unfollow(cross(cur), "cheery") // no-op
	uassert.False(t, IsFollowing(bob, "cheery"))
	pi, _ = GetProject("cheery")
	uassert.Equal(t, 0, pi.Followers)
}

func TestWeekStreak(t *testing.T) {
	p := &Project{days: avl.NewTree()}
	// 2026-12-16 is a Wednesday.
	now := time.Date(2026, 12, 16, 12, 0, 0, 0, time.UTC)
	today := now.Unix() / 86400
	uassert.Equal(t, 0, p.weekStreak(now))

	// Shipped last week and the week before, not yet this week: streak 2.
	bump(p.days, padInt(int(today-7)))
	bump(p.days, padInt(int(today-14)))
	uassert.Equal(t, 2, p.weekStreak(now))

	// Ship today: streak 3.
	bump(p.days, padInt(int(today)))
	uassert.Equal(t, 3, p.weekStreak(now))

	// A gap breaks it: only weeks after the gap count.
	q := &Project{days: avl.NewTree()}
	bump(q.days, padInt(int(today)))
	bump(q.days, padInt(int(today-21)))
	uassert.Equal(t, 1, q.weekStreak(now))

	// Monday and Sunday land in the same week.
	monday := time.Date(2026, 12, 14, 0, 0, 0, 0, time.UTC).Unix() / 86400
	sunday := time.Date(2026, 12, 20, 0, 0, 0, 0, time.UTC).Unix() / 86400
	uassert.Equal(t, weekOf(monday), weekOf(sunday))
	uassert.Equal(t, weekOf(monday)-1, weekOf(monday-1))
}

func TestRenderPages(t *testing.T) {
	home := Render("")
	uassert.True(t, strings.Contains(home, "ON-CHAIN CHANGELOG") || strings.Contains(home, "Register your project"), "home hero")
	uassert.True(t, strings.Contains(home, "data:image/svg+xml;base64,"), "heatmap")
	uassert.True(t, strings.Contains(home, "Shipping streaks"), "leaderboard")
	uassert.True(t, strings.Contains(home, "Latest releases"), "feed")

	project := Render("p/tavern-app")
	uassert.True(t, strings.Contains(project, "# Tavern App"), "project title")
	uassert.True(t, strings.Contains(project, "Hello **world**"), "notes keep markdown")
	uassert.True(t, strings.Contains(project, "> - one"), "notes keep lists")
	uassert.True(t, strings.Contains(project, "func=Cheer"), "cheer link")

	release := Render("p/tavern-app/1")
	uassert.True(t, strings.Contains(release, "First release"), "release page")
	uassert.True(t, strings.Contains(release, "| Block |"), "release details")

	uassert.True(t, strings.Contains(Render("p/tavern-app/99"), "Release not found"))
	uassert.True(t, strings.Contains(Render("p/nope-nope"), "Project not found"))
	uassert.True(t, strings.Contains(Render("u/notanaddress"), "Invalid address"))
	uassert.True(t, strings.Contains(Render("about"), "Ship from code"))
	uassert.True(t, strings.Contains(Render("what/is/this"), "Page not found"))
}

func TestRenderEscapesInput(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(carol))
	Register(cross(cur), "sneaky", "[click](javascript:alert(1))", "<script>x</script>", "")
	Ship(cross(cur), "sneaky", "v1", "![img](https://evil.example/x.png)", "<img src=x onerror=alert(1)>")

	out := Render("p/sneaky")
	uassert.False(t, strings.Contains(out, "[click](javascript:"), "name link escaped")
	uassert.False(t, strings.Contains(out, "<script>"), "tagline html escaped")
	uassert.False(t, strings.Contains(out, "![img](https://evil"), "title image escaped")
	uassert.True(t, strings.Contains(out, `\<img src=x`), "notes html escaped")
	uassert.False(t, strings.Contains(out, "\n<img"), "no raw html line")
}
