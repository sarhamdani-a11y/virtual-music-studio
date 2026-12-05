# Keyword and intent map (Phase 0, MVP pages)

_No search volumes or difficulty scores are claimed: none were measured. Approved approach: free sources first (Google Keyword Planner ranges, Search Console after launch). Competitors below were observed in web search results on 2026-12-05 from a US-based search tool, which is not the same as Google rankings._

One primary intent per URL (enforced by a unit test on `primaryIntent` in `src/config/routes.ts`).

| URL                   | Primary intent                            | Secondary phrasings (same page)                             | Competitors seen in results                           |
| --------------------- | ----------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| `/`                   | play musical instruments online           | virtual instruments free, online music studio free          | virtualmusicalinstruments.com, virtualpiano.net       |
| `/instruments`        | virtual instruments online                | online instruments to play                                  | virtualmusicalinstruments.com, musicca.com            |
| `/virtual-piano`      | play piano online                         | virtual piano keyboard, online piano with computer keyboard | virtualpiano.net, CrazyGames, apronus.com             |
| `/virtual-guitar`     | play guitar online                        | online guitar simulator, virtual guitar chords              | (to research)                                         |
| `/virtual-drums`      | virtual drums online                      | play drums online, drum kit with keyboard                   | virtualdrumming.com, musicca.com, playdrumsonline.com |
| `/virtual-flute`      | virtual flute online                      | play flute online                                           | virtualmusicalinstruments.com, web-harmonium.com      |
| `/virtual-violin`     | play violin online                        | virtual violin                                              | virtualpiano.net, musicca.com                         |
| `/virtual-harmonium`  | online harmonium                          | play harmonium online, harmonium for kirtan                 | web-harmonium.com, Artium Academy, many small clones  |
| `/online-metronome`   | online metronome                          | metronome with time signature                               | D'Addario, Soundbrenner, Pickup Music, Music Gateway  |
| `/guitar-tuner`       | guitar tuner online                       | tune guitar with microphone                                 | (to research)                                         |
| `/piano-chord-finder` | piano chord finder                        | piano chords chart                                          | (to research)                                         |
| `/music-scales`       | music scale finder                        | musical scales, scale notes (replaces `/musical-scales`)    | (to research)                                         |
| `/learn`              | learn music online free                   | music lessons for beginners                                 | (to research)                                         |
| `/supported-devices`  | can I use virtual instruments on my phone | MIDI keyboard browser support                               | —                                                     |

## Observations

- Generic head terms (virtual piano, metronome) are held by established sites and big brands: expect slow progress; win with quality, speed and long-tail pages first.
- Harmonium results show many small new sites: demand exists and the bar is low, which supports the South Asian instrument differentiation.
- Next step (Phase 2): pull Keyword Planner ranges for the US, UK, CA and AU for these clusters and record them here with dates.
