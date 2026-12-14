// PKGPATH: gno.land/r/test/main

package main

import (
	"testing"

	"gno.land/p/nt/testutils/v0"

	"gno.land/r/nym-finney001/day100"
)

// Two wallets claim, one with a vote. The snapshot is the realm's home
// page: the countdown, Founding badges, the leaderboard and the wall.
func main(cur realm) {
	ada := testutils.TestAddress("ada")
	testing.SetRealm(testing.NewUserRealm(ada))
	testing.SetOriginCaller(ada)
	day100.Claim(cross(cur), "gno.land/r/demo/boards2/v1")

	bo := testutils.TestAddress("bo")
	testing.SetRealm(testing.NewUserRealm(bo))
	testing.SetOriginCaller(bo)
	day100.Claim(cross(cur), "")

	println(day100.Render(""))
}

// Output:
// # Day 100
//
// > You're on a test network. Badges claimed here are for testing; the real Day 100 badge is on gno.land mainnet.
//
// **gno.land mainnet turns 100 days old on December 21, 2026.**
//
// ```
//   ██    ██████  ██████
// ████    ██  ██  ██  ██
//   ██    ██  ██  ██  ██
//   ██    ██  ██  ██  ██
// ██████  ██████  ██████
// ```
//
// gno.land mainnet hasn't started its first day yet.
//
// **2 badges claimed so far.**
//
// Badges claimed on or before **Day 100** (December 21, 2026, UTC) are **Founding badges**: 2 so far. The chain stamps each claim with the day of its block, so nobody can backdate one.
//
// ### [Claim your free Day 100 badge](/r/nym-finney001/day100$help&func=Claim&favorite=)
//
// It's free: you only pay the network fee. In the form, you can enter the path of the app that made your first 100 days to vote for it, or leave it empty.
//
// ## Top apps of the first 100 days
//
// Voted by badge holders.
//
// | # | App | Votes |
// |---|---|---|
// | 1 | [gno.land/r/demo/boards2/v1](/r/demo/boards2/v1) | 1 |
//
// ## The wall
//
// Newest first. Open a badge to see its artwork, drawn by this realm.
//
// | # | Who | Claimed on | Voted for |
// |---|---|---|---|
// | [2](/r/nym-finney001/day100:badge/g1vfh47h6lta047h6lta047h6lta047h6l6fvla6) | g1vfh47h…vla6 | Before launch · Founding | – |
// | [1](/r/nym-finney001/day100:badge/g1v9jxzh6lta047h6lta047h6lta047h6l6e3au6) | g1v9jxzh…3au6 | Before launch · Founding | [gno.land/r/demo/boards2/v1](/r/demo/boards2/v1) |
//
// ## For builders
//
// Check the badge from your own realm:
//
// ```go
// import "gno.land/r/nym-finney001/day100"
//
// if day100.HasBadge(addr) {
// 	// welcome an early gno.land user
// }
// if day100.IsFounding(addr) {
// 	// they claimed on or before Day 100
// }
// ```
//
// The register behind this page is a reusable package: [gno.land/p/nym-finney001/milestone](/p/nym-finney001/milestone).
//
// See it in use: [gno.land/r/nym-finney001/tavern](/r/nym-finney001/tavern) is a guestbook only badge holders can sign.
//
// ---
//
// *An independent project made for the Gnome Tavern hackathon. Not affiliated with gno.land or NewTendermint.*
