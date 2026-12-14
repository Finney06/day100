// PKGPATH: gno.land/r/test/main

package main

import (
	"testing"

	"gno.land/p/nt/testutils/v0"

	"gno.land/r/nym-finney001/day100"
	"gno.land/r/nym-finney001/tavern"
)

// A wallet claims a Day 100 badge, then signs the tavern. The snapshot is
// the tavern's page: the message, shown as plain text, under the badge.
func main(cur realm) {
	ada := testutils.TestAddress("ada")
	testing.SetRealm(testing.NewUserRealm(ada))
	testing.SetOriginCaller(ada)
	day100.Claim(cross(cur), "")

	testing.SetRealm(testing.NewUserRealm(ada))
	testing.SetOriginCaller(ada)
	tavern.Sign(cross(cur), "Holder #1. Happy *Day 100*!")

	println(tavern.Render(""))
}

// Output:
// # The Day 100 Tavern
//
// A guestbook only **Day 100 badge holders** can sign. Leave a line for gno.land's first 100 days.
//
// **1 signature** · 1 Day 100 badge claimed
//
// ### [Sign the guestbook](/r/nym-finney001/tavern$help&func=Sign&message=)
//
// No badge yet? [Claim one at the Day 100 realm](/r/nym-finney001/day100) first, then come back. The Tavern checks your badge with one call, `day100.BadgeOf`, every time you sign.
//
// ---
//
// **Badge #1** · g1v9jxzh…3au6 · Before launch · Founding holder
//
// > Holder \#1\. Happy \*Day 100\*\!
//
// ---
//
// *An independent project for the Gnome Tavern hackathon. Built on the Day 100 badge.*
