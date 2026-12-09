# Duet play-proof: PR #38 (issue 13), head 9e87268

Independent of Claude Code's proof.js: own Range-capable server (serve.js), own iOS "interrupted" emulation per audio engine, own analyser, real end-of-song roll (no faked `ended`), two Apple Music round trips in a row.

Phone 390x844, dark, touch taps. Run: `node serve.js <repo> 8702` then `node proof.js http://127.0.0.1:8702/demo/gametraq/play/ pr38 <out> <repo>/demo/gametraq/play`

- PR #38: 24 pass, 0 fail (results-pr38.txt)
- main 8f86cae: 10 pass, 14 fail, reproduces Omar's bug (results-main.txt)
- First songs: 19/21 unchanged; only Tic-Tac-DMV and Monument Skies changed, to Bah, Humbug (openers-*.json)

Not proven: the real Apple Music app on a real iPhone.
