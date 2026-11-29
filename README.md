# Ember Clash — Duel Dua Petarung (Api vs Es)

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ranger-putih/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ranger-putih/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Game fighting 2 pemain di satu layar, dibuat untuk bounty make.fun
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
**Ember** si Api melawan **Glacier** si Es di arena senja antara gunung berapi
dan puncak es — best of 3 ronde, 60 detik per ronde.

## Cara main

Buka `game/index.html` di desktop Chrome (atau `node serve.ts` lalu buka
http://localhost:8080). Tanpa network: semua aset prosedural di canvas,
suara disintesis WebAudio.

|  | P1 — Ember | P2 — Glacier |
| --- | --- | --- |
| Gerak | A / D | ← / → |
| Lompat | W | ↑ |
| Blok | S (tahan) | ↓ (tahan) |
| Pukul cepat | F | K |
| Tendang jauh | G | L |
| Jurus spesial | H | ; |

Di layar judul tekan **1** untuk lawan CPU atau **2** untuk dua pemain.
Tekan **R** setelah match selesai untuk duel ulang, **M** untuk mute.

## Jurus

Tiap petarung punya 3 jurus dengan jangkauan dan recovery berbeda:

- **Jab** — cepat, jangkauan pendek (78 px), 6 damage.
- **Kick** — tendangan jauh (118 px), 10 damage, recovery lebih lama.
- **Special** — proyektil (Fireball / Frost Lance) yang terbang menyeberangi
  arena, 14 damage, butuh meter 50. Meter terisi saat menyerang dan kena hit.

Ada hitstop, knockback, damage mengambang, percikan api/es, dan layar
berguncang saat pukulan mendarat. Blok menahan 3/4 damage.

## Struktur kode

- `game/src/config.js` — konstanta arena, jurus, definisi petarung.
- `game/src/random.js` — RNG deterministik (mulberry32) untuk replay.
- `game/src/fighters.js` — state petarung, jurus, damage.
- `game/src/world.js` — simulasi: gerakan, hitbox, proyektil, ronde, timer.
- `game/src/cpu.js` — autopilot CPU (mendekat, menyerang, blok, spesial).
- `game/src/input.js` — keyboard dua pemain di satu keyboard.
- `game/src/render.js` — gambar arena, petarung prosedural, HUD, layar.
- `game/src/audio.js` — suara WebAudio yang disintesis, tanpa file audio.
- `game/src/shots.js` — adegan screenshot deterministik (`?shot=duel|clash|end|start`).
- `game/src/main.js` — loop game, pilih mode, rematch.
- `main.ts` — program hand-in: menyalin `game/` + `screenshots/` ke `/output`
  dan menulis `dossier.json` (Node 22, stdlib saja).

## Screenshot

`screenshots/` berisi 4 render asli dari kode game di browser (cover =
`1-cover-duel.jpg`): duel dengan Frost Lance di udara, adu tendangan,
ronde berakhir K.O., dan layar judul. Adegan diambil lewat `?shot=` dengan
seed tetap — frame yang sama selalu dihasilkan dari simulasi yang sama.

## Lisensi

MIT — lihat `LICENSE`.
