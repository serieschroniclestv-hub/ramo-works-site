# GameTraq music (Omar's tracks)

`play/gt.js` plays these songs low in the background (25% to start). The playlist rotates across the library: each game opens on its own song (by its place in `GT.CATALOG`), then rolls to the next one. The player shows the **song name only**, credited **Various Artists**. Music and effects each have their own volume under the ♪ button.

| File | Song (as shown in the player) |
|---|---|
| `looking-at-me-remix.mp3` | Looking at Me (Remix) |
| `fairytales.mp3` | FairyTales |
| `supposed-to.mp3` | Supposed To |
| `ready-stay-for-the-story.mp3` | Ready / Stay for the Story |
| `snicketrock-lemonity.mp3` | SnicketRock-Lemonity |
| `adhd-ing.mp3` | ADHDing |
| `choose-me.mp3` | Choose Me |
| `little-bit-family-vibe.mp3` | Little Bit |
| `little-bit-party-club-remix.mp3` | Little Bit (Party Remix) |

**Excluded by Omar:** LoveOnMe. Do not add it.

To add a song, put the MP3 here (about 128 kbps keeps it phone-friendly) and add a line to `TRACKS` at the top of `play/gt.js`. To drop one, set its `on: false`. If no song can load, the stand-in go-go beat plays.
