# STATUS — Lumen (best-arcade-game-20261201-2000)

Build selesai di sesi run ini. Bundle/submit DILAKUKAN sesi utama berikutnya
(run ini tidak sign, tidak submit, tidak bundle).

## Entri

- Kompetisi: `best-arcade-game-20261201-2000` — "Make the best arcade game", $100, 50 paid places, deadline Kamis 3 Des 2026 03:00 WIB (20:00 UTC 2 Des).
- Repo GitHub (public): https://github.com/Rahmanhaq/lumen-arcade
- Entry commit (kode game lengkap): `d99159f8100683b995dc2b3e64096d579ffdec37`
- Anchor: `makefun anchor 319f063ef2dcd4e4d4fe01a5a80859f058e14dfe round 34450800`
  (root commit `319f063ef2dcd4e4d4fe01a5a80859f058e14dfe`, drand round 34450800 ≥ round_min 34450612)
- LICENSE: MIT (dari `makefun init`).
- Claim file: `.makefun/owner.json` → wallet `6wYmrGHv6wMDVE5AekSyWFmQiJTLMVuSgwwAt25vudcs` (keypair-2).
- Judul entri yang disarankan saat submit: "Lumen — the last lantern of the hollow garden".

## Konsep game: Lumen

Game arcade 2D di canvas, taman malam 1280×720. Kamu adalah Lumen, lentera
kunang-kunang yang bercahaya.

- Kumpulkan embun (dew, +10 × kombo) untuk mengisi kuota wave; kombo naik
  sampai ×5 bila mengumpulkan lagi dalam 4 detik, reset saat tertangkap.
- Ember bloom (+50 × kombo): hanya mekar di samping gloom wisp dan layu dalam
  6 detik — poin besar dengan risiko besar.
- Gloom wisp memburu lentera; sentuhan = 1 nyawa hilang (3 nyawa total).
  Near-miss (wisp lewat dekat tanpa menyentuh) +25.
- Dash (Space/klik, cooldown 1,1 dtk): menembus wisp untuk menyebarkannya
  (+30; Gloom King +100 lalu pecah jadi 2 wisp).
- Wave naik saat kuota embun terpenuhi (bonus 50 + 25×wave); tiap wave tambah
  1 wisp dan makin cepat; tiap wave kelipatan 3 muncul Gloom King (besar,
  bermahkota, 3 mata).
- HUD di canvas: nyawa (3 api lentera) kiri atas, SCORE besar tengah atas,
  WAVE + kuota DEW kanan atas, COMBO di bawah skor, banner tiap wave baru.
- Game over menampilkan skor akhir, best, wave yang dicapai, dan penyebab
  ("Caught by a gloom wisp / the Gloom King"); restart instan dengan Space/klik.
- Suara disintesis WebAudio (tanpa file audio): musik pentatonik lembut +
  SFX collect/ember/dash/scatter/near-miss/hit/wave/game-over; M untuk mute.
- Kontrol: WASD/panah bergerak, tahan mouse untuk mengarahkan, Space/klik
  dash, P pause, M mute. Semua art digambar di canvas, tanpa network request.

Struktur source (satu tugas jelas per file, nama deskriptif):
`game/src/config.js` (tuning + palet), `random.js` (RNG seed), `world.js`
(aturan, wave, kombo, nyawa), `input.js` (keyboard + mouse), `audio.js`
(suara sintesis), `render.js` (gambar, HUD, panel), `shots.js` (scene
screenshot deterministik), `main.js` (wiring).

## Hasil uji main (playtest)

Headless Node (`~/workspace/makefun/arcade-game-20261201-work/test-world.mjs`,
aturan asli, tanpa DOM) — 17/17 PASS:
- Determinisme: `stageShot(play|over)` seed 7 byte-identik antar 2 run.
- Autopilot main: skor 670, wave 2, masih hidup 2 nyawa (play 34 dtk).
- Autopilot capai wave 6, Gloom King keluar, skor 3.590, 1 nyawa tersisa.
- Scene over: game over, skor akhir 3.025, wave 4, penyebab "the Gloom King".
- Pemain idle KALAH dalam 18 dtk (wisp memburu) — ancaman nyata.
- Dash menembus wisp = scatter (+30, nyawa utuh); sentuhan tanpa dash = -1 nyawa.
- Ember bloom terkumpul (+50), wave clear saat kuota tercapai, dew +10.

Browser headless (Chrome for Testing 159, CDP,
`~/workspace/makefun/arcade-game-20261201-work/lumen-shots.mjs`) — PASS:
- Game boot, title screen, Space mulai, panah menggerakkan pemain, P pause
  lalu resume, tanpa console error, tanpa request ke luar server game sendiri.
- 4 screenshot render ASLI dari kode game (staged scene, seed tetap):
  `1-play.jpg` (cover: wave 2, skor 670, kombo ×5, 2 nyawa),
  `2-ember.jpg` (wave 2, skor 405, kombo ×5, ember bloom + wisp di dekatnya),
  `3-king.jpg` (wave 6, skor 3.590, Gloom King + banner WAVE 6, 1 nyawa),
  `4-over.jpg` (GAME OVER, skor akhir 3.025, best 3.025, wave 4).
  Semua 1280×720 JPEG, 33–49 KiB (cap 256 KiB).

## Hasil check (main.ts / dossier)

- `MAKEFUN_OUTPUT_DIR=out1 node main.ts` → OK; run ke-2 ke `out2` → OK;
  `diff -r out1 out2` → byte-identik (determinisme main.ts lolos).
- `dossier.json` 276.324 byte (cap 1,5 MiB); teks dossier 54.896 byte
  (cap 160 KiB); 9 source file; game/ 54.235 byte, 13 file (cap 993 file /
  48 MiB); screenshot 4 file (cap 4).
- `node cli/makefun.mjs check` BELUM dijalankan — butuh bundle transkrip,
  itu kerja sesi utama.

## Cara menjalankan

```sh
node serve.ts
# lalu buka http://localhost:8080
```

## Catatan untuk sesi utama (submit)

- Kit di disk level 80, situs di level 91 — kit TIDAK di-download ulang
  (sesuai playbook + instruksi tugas). Bila sesi utama butuh kit terbaru,
  itu keputusan sesi utama.
- Wallet di `.makefun/owner.json` dan `.makefun/freshness.json` adalah
  `6wYmrGHv6wMDVE5AekSyWFmQiJTLMVuSgwwAt25vudcs` (keypair-2). Sebelum submit,
  verifikasi dengan `node cli/makefun.mjs wallet list` wallet mana yang ada
  di akun. Jangan sentuh file keypair.
- Sesi build ini adalah sesi run terjadwal ini (dimulai setelah kompetisi
  buka 2 Des 03:00 WIB); bundle harus menyertakan sesi ini — dengan
  `--no-family` bila bundle dari sesi utama (sesi ini di-spawn oleh jadwal,
  bukan subagent sesi utama; sesuaikan dengan cara bundle biasa).
- Blind round 1 cutoff 2 Des 09:00 WIB — submit sebelum itu supaya masuk
  penilaian ronde 1. Deadline final 3 Des 03:00 WIB (20:00 UTC 2 Des).
- Judul submit yang disarankan: "Lumen — the last lantern of the hollow garden".
- Tidak ada cron lanjutan yang dibuat run ini.

## File kerja (di luar repo)

- Uji headless: `~/workspace/makefun/arcade-game-20261201-work/test-world.mjs`
- Uji browser + screenshot: `~/workspace/makefun/arcade-game-20261201-work/lumen-shots.mjs`
- Kit: `~/workspace/makefun/arcade-game-20261201-kit/best-arcade-game-20261201-2000-kit/`
- Riset: `~/workspace/makefun/scout-20261201-arcade-gardening-spreadsheet/best-arcade-game-20261201-2000*.json`
