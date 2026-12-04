# GameTraq music (Omar's tracks)

`gt.js` plays these files low in the background, shuffled, one after another. The player shows the **song name only**, credited **Various Artists**.

| File to add here | Song (as shown in the player) | Omar's Drive source |
|---|---|---|
| `looking-at-me-remix.mp3` | Looking at Me (Remix) | B.LookingAtMeRemix |
| `fairytales.mp3` | FairyTales | FairyTales |
| `supposed-to.mp3` | Supposed To | S.upposed To |
| `ready-stay-for-the-story.mp3` | Ready / Stay for the Story | Ready/Stay for the Story |
| `snicketrock-lemonity.mp3` | SnicketRock-Lemonity | SnicketRock-Lemonity |
| `adhding.mp3` | ADHDing | ADHDing |
| `choose-me.mp3` | Choose Me | Choose Me.wav (file id 14QRC6hSDiD8vDow40HQqD8OPmiUP1Rrl) |

**Excluded by Omar:** LoveOnMe. Do not add it.

Convert the WAV masters to MP3 so pages load fast on a phone (about 4 MB a song):

```bash
ffmpeg -i "Supposed To.wav" -ac 2 -b:a 128k supposed-to.mp3
```

Then set `on: true` for that song in the `TRACKS` list at the top of `gt.js`. A song that is on but missing is skipped. If none are here, the stand-in go-go beat plays instead.
