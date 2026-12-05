# Audio asset licences (Phase 0 shortlist)

_Licences read on the source pages on 2026-12-05. Each asset used in production must also be recorded in `audio-assets.json` (Phase 2) with source URL, licence, date checked and attribution text._

Rules: prefer CC0 / public domain; CC BY is acceptable with attribution on `/audio-licensing`; **avoid CC BY-SA** (share-alike terms are unclear for user recordings that contain the samples); never use unlicensed commercial libraries.

| MVP instrument    | Candidate source                                                                                                                                  | Licence (as stated by source)                                       | Fit                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Piano             | VSCO 2 Community Edition upright/grand ([Versilian](https://versilian-studios.com/vsco-community/))                                               | CC0 ("Creative Commons 0 (i.e. public domain)")                     | Primary                                                             |
| Piano             | Salamander Grand Piano ([sfzinstruments](https://sfzinstruments.github.io/pianos/salamander))                                                     | CC-BY-3.0                                                           | Higher quality option; needs attribution                            |
| Acoustic guitar   | University of Iowa MIS guitar ([Iowa MIS](https://theremin.music.uiowa.edu/mis.html))                                                             | "may be downloaded and used for any projects, without restrictions" | Primary; strumming needs extra work                                 |
| Drums             | Big Rusty Drums, Swirly Drums, Unruly Drums ([sfzinstruments drums](https://sfzinstruments.github.io/drums))                                      | CC0-1.0 (per listing; confirm on each repository)                   | Primary                                                             |
| Drums             | Muldjord Kit, Naked Drums                                                                                                                         | CC-BY-4.0                                                           | Alternatives                                                        |
| Flute             | VSCO 2 CE flute                                                                                                                                   | CC0                                                                 | Primary                                                             |
| Violin            | VSCO 2 CE violin                                                                                                                                  | CC0                                                                 | Primary (sustain loops to be checked)                               |
| Harmonium         | Freesound #330410 by donyaquick, "harmonium samples all keys and drones" ([page](https://freesound.org/people/donyaquick/sounds/330410/remixes/)) | CC0                                                                 | Primary; quality review needed; commission or buy if it falls short |
| Percussion extras | VCSL ([Versilian](https://versilian-studios.com/vcsl/))                                                                                           | CC0                                                                 | Congas, tambourines etc. for later phases                           |

Reference: the [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) project packages several of these (piano, violin, flute from VSCO 2; guitar from Iowa; harmonium from Freesound 330410) and states its samples as CC-BY 3.0. We will take samples from the **original sources** above, not from that repackaging, so the original (more permissive) licence applies.

## Phase 2 outcome (2026-12-05)

None of the sources above could be downloaded from the build environment (network blocked), and no R2 bucket exists yet. All six MVP instruments therefore ship with sounds synthesised by our own code (register: `src/config/audio-assets.ts`, shown on `/audio-licensing`). This shortlist stays valid for a later upgrade to recorded samples.

## Open

- Listen-test each set for quality, noise and tuning before committing (Phase 2 start).
- South Asian instruments beyond harmonium (tabla, sitar, bansuri, santoor) have no shortlisted free source yet: budget for a paid library or commissioned recordings (approved, quote first).
