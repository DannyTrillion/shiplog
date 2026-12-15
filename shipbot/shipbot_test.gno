package shipbot

import (
	"strings"
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/p/nt/urequire/v0"
	"gno.land/r/demo/shiplog"
)

func TestShipbot(cur realm, t *testing.T) {
	pi, ok := shiplog.GetProject(slug)
	urequire.True(t, ok, "registered at init")
	uassert.Equal(t, "gno.land/r/demo/shipbot", pi.RealmPath)

	// Unit tests run init() without a deployer; on chain, admin is the deployer.
	admin = testutils.TestAddress("admin")

	// Strangers can't announce.
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("stranger")))
	uassert.AbortsContains(t, cur, "only the admin", func(cur realm) {
		Announce(cur, "v9", "Fake", "")
	})

	testing.SetRealm(testing.NewUserRealm(admin))
	n := Announce(cross(cur), "v1.1.0", "Second release", "Posted via Announce.")
	uassert.Equal(t, 2, n)

	r, _ := shiplog.LatestRelease(slug)
	uassert.Equal(t, "gno.land/r/demo/shipbot", r.RealmPath)
	uassert.True(t, strings.Contains(Render(""), "v1.1.0"))
}
