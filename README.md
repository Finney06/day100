# Day 100

gno.land mainnet launched on September 12, 2026. On December 21, 2026 it
turns 100 days old.

Day 100 turns any address's first 100 days on gno.land into a short story.
The story covers:

- the first move;
- transactions;
- packages shipped;
- lines of Gno;
- the favourite realm;
- the busiest hour;
- a persona.

It ends on a card you can share and a badge you can claim on-chain. Each
claim lands on a public wall and can carry a vote for the app that made your
first 100 days.

<!-- Links: fill in at submission -->
- **Web app:** _link_
- **Realm on mainnet:** `gno.land/r/nym-finney001/day100`
- **Realm on testnet:** _link_
- **Demo video:** _link_

## What's in this repo

| Path | What it is |
|---|---|
| [`gno/p/milestone`](gno/p/milestone) | A reusable package: an append-only, numbered register of "I was there" claims |
| [`gno/r/day100`](gno/r/day100) | The Day 100 realm: badges, votes, the wall and the leaderboard, with its own pages on gno.land |
| [`gno/r/tavern`](gno/r/tavern) | The Day 100 Tavern, a guestbook only badge holders can sign. It shows another realm building on the badge |
| [`web`](web) | The web app (Next.js) that reads public chain data and plays the story |

The three Gno packages depend on each other in one direction only:

```
p/milestone  ←  r/day100  ←  r/tavern
 (register)     (badges)     (holders-only guestbook)
```

They're published in that order.

## Code walkthrough

### `p/milestone`: the register

`milestone` is a package, so it holds no state of its own. A realm creates a
`Register` with `milestone.New()` and decides who may claim and when. The
register handles the bookkeeping:

- **`Add(addr, height, time, note)`** records a claim. It rejects an invalid
  address and a second claim from the same address. Serial numbers start at
  1 and follow claim order.
- **`Has`, `Get` and `BySerial`** look up one claim, by address or by number.
- **`Latest(offset, count)`** returns one page of claims, newest first.
  `Pages(perPage)` says how many pages there are.

Claims are stored in two AVL trees:

- one keyed by address;
- one keyed by a zero-padded serial (`0000000042`), so keys sort in claim
  order.

Every lookup costs O(log n), and so does jumping to any page. Reads return
copies, so a caller can't change a stored claim. Nothing in the package
deletes or edits a claim.

**Why a separate package:** the policy (who can claim, and when) stays in
the realm, and the register can be reused. Any realm can use it for its own
badges, attendance lists or launch walls.

### `r/day100`: the badge

| Function | Who can call it | What it does |
|---|---|---|
| `Claim(cur, favorite)` | any wallet, once | Gives the caller the next badge number and records the block, the time and the gno.land day. `favorite` is optional: a realm path or a pasted gno.land link, which adds one vote for that app |
| `HasBadge(addr)`, `BadgeOf(addr)` | anyone, including other realms | Whether an address has a badge, its number and the day it was claimed |
| `TotalBadges()`, `TopApps(n)`, `VotesFor(path)` | anyone | Wall and leaderboard data. Ties are listed alphabetically, so the order is stable |
| `DayOf(t)`, `Today()` | anyone | The gno.land day: whole UTC days since launch, so Sep 12 is Day 0 and Dec 21 is Day 100 |
| `SetPaused(cur, p)`, `SetSiteURL(cur, url)` | the owner only | Pause new claims; set the link to the web app shown on the realm's page |

Every change emits an event (`Claim`, `Paused`, `SiteURL`), so indexers and
other tools can follow along without scanning state.

`Render` serves three pages on gno.land itself:

- **The home page:** a countdown to Day 100, a "Claim" link, the Top apps
  board, the newest claims and a code sample for builders.
- **`:wall?page=N`:** every claim, 50 per page.
- **`:badge/<address or @username>`:** one badge.

Judges and users can see it working without our web app.

### `r/tavern`: building on the badge

The tavern is a guestbook that only badge holders can sign. It keeps no
member list of its own. On every `Sign`, it calls `day100.BadgeOf(addr)` and
refuses callers without a badge. A realm needs only that one import and one
call to gate a feature on the badge.

| Function | Who can call it | What it does |
|---|---|---|
| `Sign(cur, message)` | any badge holder's wallet | Leaves a message of up to 280 characters. Signing again rewrites it and marks it as edited |
| `Hide(cur, addr, hidden)` | the owner only | Hides a message that breaks the rules, or shows it again |
| `HasSigned`, `EntryOf`, `Count`, `Newest(skip, n)` | anyone | Read the guestbook, newest first |

### How the code stays safe

| Rule | How the code enforces it | Test that proves it |
|---|---|---|
| One badge per address | `milestone.Add` refuses a second claim | `TestAdd_Twice`, `TestClaim_Twice` |
| Badges come from real wallets, not contracts | `Claim` and `Sign` check `cur.Previous().IsUserCall()` | `TestClaim_NotFromWallet`, `TestSign_NotFromWallet` |
| A bad vote can't leave a half-made badge | the vote is checked before anything is written | `TestClaim_BadVoteLeavesNoBadge` |
| Votes are real realm paths, and Day 100 can't vote for itself | `cleanFavorite` turns pasted links into paths, then checks them against a strict pattern | `TestCleanFavorite` |
| Owner powers are limited | only `SetPaused`, `SetSiteURL` and `Hide` check `ownable`. No function edits or deletes a badge, a vote or someone's message | `TestPause`, `TestSetSiteURL`, `TestHide` |
| Only badge holders sign the tavern | `Sign` asks `day100.BadgeOf` on every call | `TestSign_NeedsBadge`, `TestSign_WithBadge` |
| A message can't change the page around it | the tavern escapes Markdown before display; Day 100 strips backticks and caps lengths | `TestEscape`, `TestRender` |
| Stored data can't be changed through a read | every read returns a copy | `TestLatest_ReturnsCopies` |
| The day maths is right at the edges | Day 0, Day 100 and times before launch | `TestDayOf`, `TestCountdown` |

### Tests

There are 34 tests across the three packages: 8 for milestone, 17 for
day100 and 9 for the tavern. The tavern tests claim real badges through the
real Day 100 realm, so they test the two realms working together.

Run them from a clone of [gnolang/gno](https://github.com/gnolang/gno), with
this repo's `gno/` folders copied into `examples/gno.land/`:

```
gno test ./gno.land/p/nym-finney001/milestone ./gno.land/r/nym-finney001/day100 ./gno.land/r/nym-finney001/tavern
```

## The web app

`web/` is a Next.js app. It doesn't need a wallet to read a story.

1. **Find the address.** Paste a `g1…` address or a gno.land username. The
   app resolves the username through the public user registry
   (`gno.land/r/sys/users`), and the story then greets you by name.
2. **Read the chain.** The server queries gno.land's public indexer on
   mainnet and on the testnet. It splits each chain into block ranges and
   reads them in parallel, and the loading screen shows real progress.
   Finished stories are cached for 10 minutes.
3. **Build the stats.** The app works out:
   - the first move;
   - transactions per day;
   - packages deployed and their lines of Gno, read from the chain;
   - the apps used;
   - the busiest hour, in the viewer's own time zone;
   - the longest streak.
4. **Place the address among everyone on mainnet.** A snapshot of the
   whole network (see below) gives its arrival rank ("address #212 of
   5,636") and the share of addresses it out-transacted.
5. **Pick a persona** with fixed rules, so anyone can check why they got
   theirs:

   | Persona | Rule (checked in this order) |
   |---|---|
   | Newcomer | fewer than 3 transactions |
   | Pioneer | first move by Day 6, and at least 10 transactions |
   | Architect | 3 or more packages, or 800+ lines of Gno |
   | Regular | a 5-day streak, or 15+ active days |
   | Explorer | 5 or more apps used |
   | Night Owl | busiest hour before 5 AM, and at least 10 transactions |
   | Wanderer | everyone else |

6. **Play the story** as 3D glass slides, and end on a card you can save as
   an image or share on X. The story adapts to the address: a builder sees
   their packages, lines of Gno and busiest hour, while an address with only
   a few transactions sees each move it made, where it stands on gno.land,
   and the apps most people use.
7. **Claim the badge.** Adena signs a `Claim` call to the Day 100 realm, with
   a vote for your most-used app already filled in.

### The network snapshot

`node web/scripts/chain-snapshot.mjs` reads every successful mainnet
transaction from the public indexer, 12 block ranges at a time (a few
minutes). It writes two files:

- **`src/data/mainnet-summary.json`:** totals, transactions per day, and
  the most-used apps by unique addresses. The app shows these on the start
  page and in every story.
- **`src/data/mainnet-ranks.json`:** only two distributions: each address's
  first block, sorted, and how many addresses signed how many
  transactions. It holds no addresses. The server uses it to place one
  address among everyone else, and it is never sent to browsers.

Run it again before each release to refresh the numbers. An address that
arrived after the snapshot still gets a place, after everyone in it.

### Run it locally

```
cd web
npm install
npm run dev
```

Optional settings:

| Variable | Default |
|---|---|
| `NEXT_PUBLIC_DAY100_REALM` | `gno.land/r/nym-finney001/day100` |
| `NEXT_PUBLIC_DAY100_NETWORK` | `onyx` (set `mainnet` for mainnet) |
| `NEXT_PUBLIC_SITE_URL` | the site's own address, for share links |

## Publish the Gno packages

When the app runs locally, open `/deploy`. That page publishes the three
packages in order with Adena, and each one is signed in your wallet. To
publish under another namespace, run `node gno/set-namespace.mjs <name>`
first, then run the tests again.

---

*An independent project made for the Gnome Tavern hackathon. Not affiliated
with gno.land or NewTendermint.*
