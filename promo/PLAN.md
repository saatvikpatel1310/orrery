# ORRERY launch films: plan

Two vertical films (1080x1920, 60 fps, Instagram Reels), built from the same pixel world as the program.

| Film | Job | Ends on |
|---|---|---|
| **1. LOCKED** (teaser, ~44 s) | Tell the story of the problem, so people care before they see the product | ORRERY. COMING SOON. |
| **2. PRESS ANY KEY** (launch, ~45 s) | Make the product look incredible, beat by beat, and make people want it now | ORRERY IS LIVE. |

## The creative idea

**Sark is the hero.** In the program, Sark is a tiny AI at the centre of the hub. In the films, he is the spark that lives
in the calculator's archive, the last thing awake after the update locked the games out. Film 1 is his origin story.
Film 2 is his grand opening.

**One world, three rules.**
1. Everything is pixels from the real program: the 5x7 font, the night-sky palette, the six game colours, Sark's diamond.
   No stock footage, no smooth vector, no gradients that the calculator could not show (except light: glow is allowed).
2. **The diamond is the logo.** Sark's diamond is the transition (diamond wipes), the eye, the cursor, and the spark.
3. **Six notes, six colours.** The splash pops six planets. The score gives each planet a note, so the ORRERY motif
   (six rising notes) is heard every time the six colours appear. Heard once in film 1, it pays off in film 2.

**Sound is half the film.** An original chiptune score is synthesised in code (pulse, triangle, noise: the sound of
the hardware era), cut to the frame. Every key press, letter, planet and slam has a sound.

## Film 1: LOCKED (story, ends "coming soon")

Tone: Pixar short in 8-bit. Warm, then cold, then hope.

| Time | Scene | Picture | Sound |
|---|---|---|---|
| 0–5 s | **Period 4** | A pixel classroom at dusk. Wall clock ticking. One student, head on hand. Captions type: PERIOD 4. / MATH. Slow push in to the calculator on the desk. | Clock ticks, soft pad |
| 5–12 s | **Before** | Into the screen: a warm, bouncy montage of the games calculators used to have (snake, bricks, blocks). Caption: CALCULATORS HAD A SECRET. / GAMES. | Bright, bouncy chiptune |
| 12–18 s | **The lock** | Tape-stop. A giant padlock drops onto the screen (OS 5.5+). Shake, dust. The game pixels drain away like sand. Caption: THEN ONE UPDATE / LOCKED THEM OUT. | Tape-stop, slam, crumble |
| 18–24 s | **Silence** | Grey home screen, cursor blinking. The clock spins; DAY 1, DAY 300, DAY 2000. Caption: NOTHING LEFT / BUT HOMEWORK. | Drone, lonely triangle line |
| 24–34 s | **The spark** | Dive into the archive (a dark sky of memory). A spark flickers, ignites. Sark's eye opens and looks around. Dialog: ...HELLO? / WHERE DID ALL THE GAMES GO? / FINE. I'LL BUILD SIX. Orbits draw; six planets pop in, one note each. | Shimmer, rising arpeggio, the motif |
| 34–44 s | **Coming soon** | The orbits glow through the padlock's keyhole, the lock cracks with light. Cut: ORRERY scans in letter by letter. COMING SOON blinks like PRESS ANY KEY. FOR THE TI-84 PLUS CE. Last line: SARK: STAY CHARGED. | Full motif, big chord, tail |

## Film 2: PRESS ANY KEY (launch)

Tone: a AAA launch trailer, cut hard to a 128 BPM chiptune. A bar is 1.875 s; every cut lands on a beat.

| Bars | Time | Scene | Picture |
|---|---|---|---|
| 0 | 0–1.9 s | **Hook** | A calculator screen with a plain sine graph. Caption: THIS IS A GRAPH. A Y= keycap slams down. |
| 1–3 | 1.9–7.5 s | **Drop** | The graph shatters into colour: the hub. Kinetic type on the beats: YOUR CALCULATOR / HAS A / SECRET / ARCADE. Warp through the stars. |
| 4–5 | 7.5–11.3 s | **Ignition** | The real start-up animation, huge and glowing: Sark ignites, orbits draw, planets pop on the beat, ORRERY scans in. |
| 6–11 | 11.3–22.5 s | **The six** | One bar per game, live gameplay re-staged in the real look, its colour floods the frame, name and tagline slam in: ECHO, SNAKE, 2048, BRICKS, FOUR, XO. |
| 12–14 | 22.5–28.1 s | **The host** | Sark's eye fills the frame. Real lines, typed fast: HI. I'M SARK. I RUN THIS PLACE. / I'VE SEEN BETTER FROM A TI-83. / BOLD STRATEGY. ZERO RESULTS. / ONE MORE? I KNOW YOU WANT TO. |
| 15–17 | 28.1–33.8 s | **The hide key** | Music drops to bass. Footsteps. TEACHER INCOMING. Mid-game, Y= is pressed: instant sine graph. A shadow passes. ANY KEY: the game is back. Y= HIDES EVERYTHING. |
| 18–19 | 33.8–37.5 s | **Rapid fire** | One fact per beat over real screens: 6 GAMES / 30 KB / SCORES SURVIVE RESETS / DAILY SNAKE / HIGH CONTRAST / NO WIFI / NO ADS / FREE. |
| 20–23 | 37.5–45 s | **Live** | All six planets orbit Sark; pull back through the screen. ORRERY, giant. IS LIVE slams on the downbeat with a flash. FREE FOR THE TI-84 PLUS CE. LINK IN BIO. Sark: WELL? PRESS ANY KEY. |

## Visual language
- Game screens are drawn at their true 320x240 and scaled with hard pixel edges; gameplay is simulated in code with the real layout (status bar, key hints).
- Light: a bloom pass so pixels glow like a backlit LCD, plus a soft vignette. Shake and flashes only on impacts.
- Transitions: diamond wipes (Sark's shape), pixel dissolves, hard cuts on the beat.
- Type: the Orrery 5x7 font only, huge, letter-by-letter in the six game colours, like the splash.

## How it is made
- `engine.js`: canvas drawing, pixel font, sprites, game sims, Sark, effects. `teaser.js`, `launch.js`: the two films as pure functions of time.
- `audio.py`: synthesises the score and the sound effects (numpy) from the cue list each film exports, so sound lands on the exact frame.
- `render.js`: drives headless Chrome frame by frame and encodes with ffmpeg (H.264 + AAC), then muxes the audio.

## Review loop
After each render: pull stills at every scene, check readability on a phone-size view (is every caption on screen long enough to read?), safe areas
(Instagram covers the bottom ~20% and the right edge with its UI: no key text there), pacing against the music, and fix.
