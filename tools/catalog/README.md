# Song catalogue

`games/data/` is generated. The raw downloads (about 100 MB) are not in this repo: keep them in one folder, run everything from that folder, and pass the old song list as `<base>`.

    node <repo>/tools/catalog/build.js <base songs.json> <repo>/games/data

Refreshing the raw files (each one resumes where it stopped):

- `crawl.js`, `crawl-more.js`: Spotify totals per song, from Kworb artist pages
- `genre1.js`: picks the one genre each song belongs to; add misplaced artists to its lists
- `apple.js <base>`: explicit flag, genre and first release date from Apple
- `jp.js <base>`: Japanese titles, so Japanese songs match their totals
- `fetchnew.js`: well-known songs we don't have yet, from Deezer
- `dz.js`: the real main artist for songs that came from Deezer
- `inst.js`: marks instrumentals, from lrclib
- `years.js`: earliest release in Apple's store, for Filipino songs and songs we only know from a reissue
- `xid.js`: uncensored audio for explicit songs

Anime (run in this order, then `build.js` with `GAMES=<repo>/games` set):

- `anime-seasons.js`: the 50 most popular shows of every season since 1985, from AniList
- `anime-themes.js`: their openings and endings, from AnimeThemes
- `anime-score.js`: scores each theme by the show's popularity, its place in its season, and opening or ending
- `anime-showyears.js <base>`: air dates for shows that only the older theme list has, so a song cannot be newer than its show
- `anime-fetch.js <min members>`: finds the missing ones on Deezer
- `jptitles.js`: hand-checked pairs of romanized and Japanese titles

How a song is ranked in a country: its real streams there if it charted, otherwise its worldwide total times the share of the artist's listeners in that country.
After a rebuild, change `DATA_V` in `games/shared/core.js` and run `node tools/check.mjs`.
