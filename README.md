# Day 100

[![Gno tests](https://github.com/Finney06/day100/actions/workflows/gno-tests.yml/badge.svg)](https://github.com/Finney06/day100/actions/workflows/gno-tests.yml)

**Your first 100 days on gno.land, played back as a story and sealed with an on-chain badge.**

gno.land mainnet launched on September 12, 2026. On **December 21, 2026** it
turns 100 days old. Day 100 is made for that moment. Paste any wallet address
or @username, and its first 100 days play back as a short story. The story
ends on a card to share and a numbered badge to claim on gno.land.

<p align="center"><img src="docs/story.gif" width="270" alt="A sample builder's Day 100 story playing: transactions, packages shipped, lines of Gno, top realm, busiest hour, rank, persona and the share card"></p>

| | |
|---|---|
| **Live app** | [first100days.vercel.app](https://first100days.vercel.app) |
| **Demo video (90s)** | [Watch on YouTube](https://www.youtube.com/watch?v=g65Rq2Dfxh0) |
| **Mainnet · Day 100 realm** | [gno.land/r/nym-finney001/day100](https://gno.land/r/nym-finney001/day100) (block `2,327,983`, approved & live · [Founding Badge #1](https://gno.land/r/nym-finney001/day100:badge/g1z98djfjxyccp6hnlhehuprqq4xwtjkrlwqnkz0) claimed at block `2,332,393`) |
| **Mainnet · Day 100 Tavern** | [gno.land/r/nym-finney001/tavern](https://gno.land/r/nym-finney001/tavern) (block `2,328,027`, approved & live · Signature `#1` live) |
| **Mainnet · Milestone package** | [gno.land/p/nym-finney001/milestone](https://gno.land/p/nym-finney001/milestone) (block `2,327,957`, approved & live) |
| **Onyx testnet** | [onyx.testnets.gno.land/r/nym-finney001/day100](https://onyx.testnets.gno.land/r/nym-finney001/day100) (all 3 packages published & approved) |

![The Day 100 start page](docs/hero.jpg)

## Try it in 60 seconds

1. Open **[first100days.vercel.app](https://first100days.vercel.app)** and
   click the **builder** sample, or paste any `g1…` address or @username.
2. Watch the story. Tap or swipe to move, and hold to pause. It ends on the
   card.
3. Press **Claim badge**. Adena signs one call to `r/day100`, and the badge
   gets the next number.
4. Open the realm on gno.land. The countdown, the wall, the Top apps board
   and every badge page render right in gnoweb, without our website.
5. Sign the **Tavern**, a guestbook only badge holders can sign. It's a
   second realm that checks the badge with one call.

![Five screens from a builder's story](docs/story.jpg)

## Highlights

- **Works for any address.** A builder sees their packages, lines of Gno and
  busiest hour. A wallet with only a few transactions sees each move it
  made. For a brand-new wallet, claiming the badge can be its first
  transaction.
- **Real data from both networks.** Every story is read from gno.land's
  public indexer, on mainnet and on the Onyx testnet. Each address is ranked
  against all 5,685 mainnet addresses (snapshot from Day 93).
- **A badge other apps can build on.** `HasBadge(addr)` and `BadgeOf(addr)`
  are public. The Tavern gates its guestbook on the badge with one import
  and one call.
- **Another team's app already uses it.** [Bellcote](https://bellcote.vercel.app),
  a separate Gnome Tavern build, sends Telegram and Discord alerts from the
  `Claim` event the realm already emits, with no extra code here. Anyone can
  get a ping [when a new Founding badge is claimed](https://bellcote.vercel.app/sign/?action=watch&pkg=gno.land/r/nym-finney001/day100&event=Claim&attr=founding&value=true),
  and a builder when someone votes for their realm.
- **Founding badges, proven by the chain.** Every claim is stamped with the
  gno.land day of its block. Badges claimed on or before Day 100 are
  **Founding badges**, and any realm can check one with
  `day100.IsFounding(addr)`. Nobody can backdate a claim, so the set closes
  for good at the end of Day 100.
- **Badge art drawn on-chain (3D SVG).** Each badge's page on gno.land
  renders a 3D isometric SVG drawn directly by the realm from its own state:
  a chamfered titanium slab with a 10×10 isometric Day-100 board (your exact
  claim day extruded as a glowing crystal monolith), 3D extruded serial
  number, 100-day backlit track and Founding seal. Zero IPFS, zero image
  servers.
- **Pages on gno.land itself.** The realm's `Render` serves the countdown,
  the wall, the Top apps board and a page for every badge.
- **Made to be shared.** Save the card as a 1080×1350 image or share it on
  X. A shared link previews the sharer's own card on X, WhatsApp and
  Telegram, and the numbers in it are sealed, so an edited link can't fake
  them.
- **Safe by design, and tested.** One badge per wallet, claims only from real
  wallets, no coins taken by mistake, and no function that edits or deletes
  a badge. 39 unit tests and 3 snapshot tests cover the three packages, and
  run on GitHub on every push.
- **Smooth on modest hardware.** The 3D glass design checks how well the
  device copes, and switches to a lighter mode on older laptops and phones.

## How it fits together

![How Day 100 fits together: the story web app and the three Gno packages live on gno.land mainnet](docs/how-it-works.jpg)

Reading a story needs no wallet and stores nothing. Only claiming a badge or
signing the Tavern writes to the chain, and you sign each one yourself.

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
| `IsFounding(addr)`, `FoundingBadges()` | anyone, including other realms | Whether a badge was claimed on or before Day 100 (`FoundingLastDay`), and how many were |
| `TotalBadges()`, `TopApps(n)`, `VotesFor(path)` | anyone | Wall and leaderboard data. Ties are listed alphabetically, so the order is stable |
| `DayOf(t)`, `Today()` | anyone | The gno.land day: whole UTC days since launch, so Sep 12 is Day 0 and Dec 21 is Day 100 |
| `SetPaused(cur, p)`, `SetSiteURL(cur, url)` | the owner only | Pause new claims; set the link to the web app shown on the realm's page |

Every change emits an event (`Claim`, `Paused`, `SiteURL`), so indexers and
other tools can follow along without scanning state.

`Render` serves three pages on gno.land itself:

- **The home page:** a countdown to Day 100, a "Claim" link, the Top apps
  board, the newest claims and a code sample for builders.
- **`:wall?page=N`:** every claim, 50 per page.
- **`:badge/<address or @username>`:** one badge, with its 3D isometric SVG
  artwork. The realm draws the image itself (`art.gno`) and serves it as an
  SVG data image, which gno.land pages allow.

![100% on-chain 3D SVG badge art drawn by r/nym-finney001/day100](docs/badge.jpg)

Judges and users can see it working without our web app.

### `r/tavern`: building on the badge

The tavern is a guestbook that only badge holders can sign. It keeps no
member list of its own. On every `Sign`, it calls `day100.BadgeOf(addr)` and
refuses callers without a badge. A realm needs only that one import and one
call to gate a feature on the badge.

| Function | Who can call it | What it does |
|---|---|---|
| `Sign(cur, message)` | any badge holder's wallet | Leaves a message of up to 280 characters. Signing again rewrites it and marks it as edited. Founding holders are marked with `day100.IsFounding` |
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
| Claiming and signing are free, so no coins get stuck | `Claim` and `Sign` refuse a transaction that sends coins along | `TestClaim_RefusesCoins`, `TestSign_RefusesCoins` |
| Founding status can't be faked | it comes from the block time of the claim, never from the caller | `TestFounding`, `TestFoundingDay` |
| Only badge holders sign the tavern | `Sign` asks `day100.BadgeOf` on every call | `TestSign_NeedsBadge`, `TestSign_WithBadge` |
| A message can't change the page around it | the tavern escapes Markdown before display; Day 100 strips backticks and caps lengths | `TestEscape`, `TestRender` |
| Stored data can't be changed through a read | every read returns a copy | `TestLatest_ReturnsCopies` |
| The day maths is right at the edges | Day 0, Day 100 and times before launch | `TestDayOf`, `TestCountdown` |

### Tests

There are 39 unit tests across the three packages: 8 for milestone, 21 for
day100 and 10 for the tavern. The tavern tests claim real badges through the
real Day 100 realm, so they test the two realms working together.

There are also 3 snapshot tests (`filetests/`). Each one runs a full
scenario, such as claiming a badge and then signing the tavern, and
compares the page gno.land would show, character for character, with the
recorded one. If a change alters what users see, the test fails.

All of them run on GitHub against Gno v1.8.1 on every push (the badge at
the top of this page).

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
   5,685") and the share of addresses it out-transacted.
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
   an image or share on X. A shared link carries a sealed copy of the card's
   numbers, so its preview on X, WhatsApp or Telegram shows that person's
   card without reading the chain again. The story adapts to the address: a builder sees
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
| `NEXT_PUBLIC_DAY100_NETWORK` | `mainnet` (set `onyx` for Onyx testnet) |
| `NEXT_PUBLIC_SITE_URL` | the site's own address, for share links |
| `SHARE_SECRET` | none. A long random secret that seals the numbers in share links, so link previews can show each person's card. Without it, previews show a generic image |

## Publish the Gno packages

When the app runs locally, open `/deploy`. That page publishes the three
packages in order with Adena, and each one is signed in your wallet. To
publish under another namespace, run `node gno/set-namespace.mjs <name>`
first, then run the tests again.

## Credits

Day 100 is built on other people's open work.

**Gno packages** from the gno.land examples in [gnolang/gno](https://github.com/gnolang/gno):

- `gno.land/p/nt/avl/v0`: the sorted trees behind the badge register, the votes and the guestbook
- `gno.land/p/nt/ownable/v0`: the owner checks for pausing claims and hiding messages
- `gno.land/p/moul/realmpath/v0` and `gno.land/p/moul/txlink/v0`, by moul: page routes, and the Claim and Sign links
- `gno.land/p/nt/testutils/v0`, `gno.land/p/nt/uassert/v0` and `gno.land/p/nt/urequire/v0`: test helpers
- `gno.land/r/sys/users`: the username registry

**Web app libraries:**

- [Next.js](https://nextjs.org) and [React](https://react.dev) (MIT)
- [three.js](https://threejs.org) (MIT): the 3D glass scenes
- [Motion](https://motion.dev) (MIT): animations
- [html-to-image](https://github.com/bubkoo/html-to-image) (MIT): saving the share card as an image
- [sharp](https://sharp.pixelplumbing.com) (Apache-2.0): the link preview images
- [Vercel Web Analytics](https://vercel.com/docs/analytics) (MIT)

**Fonts:** Funnel Display, Funnel Sans, Geist Mono and Doto, from Google
Fonts, under the SIL Open Font License 1.1. The copies in `web/assets/fonts/`
come with their license files.

**Services:** gno.land's public RPC and indexer for chain data, and the
[Adena](https://adena.app) wallet for signing.

**Video music:** from [Pixabay](https://pixabay.com), under the Pixabay
Content License.

---

*An independent project made for the Gnome Tavern hackathon. Not affiliated
with gno.land or NewTendermint.*
