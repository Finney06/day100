package day100

import (
	"encoding/base64"
	"strconv"
	"strings"
)

// The badge artwork. Each badge page on gno.land shows it as an image that
// this realm draws itself, from its own data only: the badge's number, its
// holder's name and the day it was claimed. Nothing comes from outside the
// chain.

// keyPos and keyOpacity lay out the nine day keys of the Day 100 mark, on
// the same 32×32 grid as the logo, lightest first.
var (
	keyPos     = [3]string{"4.5", "13", "21.5"}
	keyOpacity = [9]string{"0.50", "0.56", "0.61", "0.67", "0.72", "0.78", "0.83", "0.89", "0.94"}
)

const (
	trackLeft  = 48  // x of Day 0 on the 100-day track
	trackWidth = 304 // Day 0 to Day 100
)

// badgeImage returns a badge's artwork as a data URI, ready for a markdown
// image on a gno.land page.
func badgeImage(serial int, name string, claimDay int, founding bool) string {
	return "data:image/svg+xml;base64," + base64.StdEncoding.EncodeToString([]byte(badgeSVG(serial, name, claimDay, founding)))
}

// badgeSVG draws a badge: the Day 100 mark, the badge number, the holder,
// a 100-day track marked at the claim day, and a Founding seal for badges
// claimed on or before Day 100.
func badgeSVG(serial int, name string, claimDay int, founding bool) string {
	var b strings.Builder
	b.WriteString(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 400 400" font-family="Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">`)
	b.WriteString(`<defs>` +
		`<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e3128"/><stop offset="1" stop-color="#03100c"/></linearGradient>` +
		`<radialGradient id="mint" cx="0.15" cy="0.05" r="0.75"><stop offset="0" stop-color="#6cf0c8" stop-opacity="0.35"/><stop offset="1" stop-color="#6cf0c8" stop-opacity="0"/></radialGradient>` +
		`<radialGradient id="violet" cx="1" cy="1" r="0.75"><stop offset="0" stop-color="#8b6cff" stop-opacity="0.32"/><stop offset="1" stop-color="#8b6cff" stop-opacity="0"/></radialGradient>` +
		`<linearGradient id="ink" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="#e6fff7"/><stop offset="0.5" stop-color="#6cf0c8"/><stop offset="1" stop-color="#b9a8ff"/></linearGradient>` +
		`<radialGradient id="key" cx="0.3" cy="0.16" r="1.18"><stop offset="0" stop-color="#e6fff7"/><stop offset="0.45" stop-color="#6cf0c8"/><stop offset="1" stop-color="#0f9a74"/></radialGradient>` +
		`</defs>`)

	// The card: dark glass, a mint glow at the top and a violet one below.
	b.WriteString(`<rect width="400" height="400" rx="36" fill="url(#bg)"/>` +
		`<rect width="400" height="400" rx="36" fill="url(#mint)"/>` +
		`<rect width="400" height="400" rx="36" fill="url(#violet)"/>` +
		`<rect x="1" y="1" width="398" height="398" rx="35" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="2"/>`)

	// The Day 100 mark: nine day keys on a mint tile, as in the logo.
	b.WriteString(`<g transform="translate(32 30) scale(1.375)"><rect width="32" height="32" rx="8.5" fill="url(#key)"/>`)
	for i, op := range keyOpacity {
		b.WriteString(`<rect x="` + keyPos[i%3] + `" y="` + keyPos[i/3] + `" width="6" height="6" rx="1.9" fill="#03261c" opacity="` + op + `"/>`)
	}
	b.WriteString(`</g>`)
	b.WriteString(`<text x="90" y="62" font-size="27" font-weight="600" fill="#ffffff">Day 100</text>`)
	b.WriteString(`<text x="368" y="50" font-size="13" fill="#dffff4" fill-opacity="0.66" text-anchor="end">first 100 days</text>`)
	b.WriteString(`<text x="368" y="68" font-size="13" fill="#dffff4" fill-opacity="0.66" text-anchor="end">on gno.land</text>`)

	// The badge number, smaller as it gets longer, and the holder.
	num := "#" + strconv.Itoa(serial)
	size := "112"
	switch {
	case len(num) >= 6:
		size = "68"
	case len(num) == 5:
		size = "84"
	case len(num) == 4:
		size = "100"
	}
	b.WriteString(`<text x="200" y="206" font-size="` + size + `" font-weight="700" letter-spacing="-3" fill="url(#ink)" text-anchor="middle">` + num + `</text>`)
	b.WriteString(`<text x="200" y="250" font-size="22" font-weight="500" fill="#ffffff" fill-opacity="0.92" text-anchor="middle">` + xmlText(name) + `</text>`)

	// The 100-day track, filled up to the claim day, with Day 100 as the
	// finish line.
	filled := 0
	switch {
	case claimDay >= 100:
		filled = trackWidth
	case claimDay > 0:
		filled = trackWidth * claimDay / 100
	}
	b.WriteString(`<rect x="48" y="286" width="304" height="8" rx="4" fill="#ffffff" fill-opacity="0.12"/>`)
	if filled > 0 {
		b.WriteString(`<rect x="48" y="286" width="` + strconv.Itoa(filled) + `" height="8" rx="4" fill="url(#ink)"/>`)
	}
	b.WriteString(`<circle cx="352" cy="290" r="6" fill="#03100c" stroke="#b9a8ff" stroke-width="2"/>`)
	when := "Claimed before launch"
	if claimDay >= 0 {
		b.WriteString(`<circle cx="` + strconv.Itoa(trackLeft+filled) + `" cy="290" r="8" fill="#e6fff7" stroke="#6cf0c8" stroke-width="3"/>`)
		when = "Claimed on Day " + strconv.Itoa(claimDay)
	}
	b.WriteString(`<text x="48" y="322" font-size="15" fill="#ffffff" fill-opacity="0.82">` + when + `</text>`)
	b.WriteString(`<text x="352" y="322" font-size="15" font-weight="600" fill="#b9a8ff" text-anchor="end">Day 100</text>`)

	// The seal.
	if founding {
		b.WriteString(`<rect x="116" y="342" width="168" height="36" rx="18" fill="url(#ink)"/>`)
		b.WriteString(`<text x="200" y="365" font-size="15" font-weight="700" fill="#04261c" text-anchor="middle">Founding badge</text>`)
	} else {
		b.WriteString(`<rect x="116" y="342" width="168" height="36" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="1.5"/>`)
		b.WriteString(`<text x="200" y="365" font-size="15" font-weight="600" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">Day 100 badge</text>`)
	}
	b.WriteString(`</svg>`)
	return b.String()
}

// xmlText escapes text for an SVG text element, so a name can't add
// markup to the drawing.
func xmlText(s string) string {
	s = strings.ReplaceAll(s, "&", "&amp;")
	s = strings.ReplaceAll(s, "<", "&lt;")
	s = strings.ReplaceAll(s, ">", "&gt;")
	s = strings.ReplaceAll(s, `"`, "&quot;")
	s = strings.ReplaceAll(s, "'", "&apos;")
	return s
}
