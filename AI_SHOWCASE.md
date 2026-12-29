# How EYE CONTACT was made with AI

I made this game with two AI assistants, Claude and Codex, and with WebStorm. The idea is mine, and I played the game at every step and decided what to keep. Claude wrote the briefs and checked the deliveries. Codex wrote almost all of the code.

## How we worked

We shared one file, [SUIVI.md](SUIVI.md), written in French. Claude would add a milestone with its rules and the proof it expected. Codex built it, tested it and wrote back in the same file, including a list of what it had not been able to check. Claude then went through the code, screenshots and measurements, and I played.

Most of the corrections started with me saying that something looked wrong, often without knowing why.

## A few examples

Both the wrist and the cloak looked elastic to me while the character walked. Claude replayed the walking formulas over one full stride and found that the forearm was stretching by 38% and the cloak by 20%. The next version had fixed lengths and a test to keep them fixed. After that I asked for more natural movement, and the cloak became a small cloth simulation that rests on the arms and legs.

The boots took three tries. The first ones looked like horse hooves. Claude drew a new pair on a [test page](prototypes/boots-prototype.html), and I refused it because the character walked like a duck. We straightened the feet, then Codex built the final boots from that page.

We did the same for the lantern flame, which was swinging left and right like a metronome. The [flame test page](prototypes/flame-prototype.html) shows the old one next to a flame that stays upright when the lantern tilts, and I chose from there.

One remark came from a young player. The character was gray, so it already looked petrified before the eye had even caught it. The cloak is now blue for player one and rust for player two. The color disappears when you are turned to stone.

Not everything came from playing. While looking into another problem, Claude noticed that if a browser refused to create the wind sound, the error would stop the whole game. Codex simulated that failure, and the game did freeze, before the first 10 meters. Now the audio can fail and you keep playing.

For the difficulty we used simulated players: six profiles, 1,000 games each. That is how we checked that HARD mode would still be playable with no warning before the eye turns.

Those simulations had a blind spot, and it took a real player to find it: you could go on forever by taking your time. Claude simulated someone who only took tiny steps, and after 15 minutes every one of those games was still running. Their median score was higher than a careful player's. None of our six profiles played like that. So each level got a 25-second limit, shown by the lantern burning down. Another player then found it unfair to lose time while the eye was staring, since all you can do is stand still. Claude tested that idea first: with the clock stopped under the stare, 25 seconds let the slow players back in, and 18 did not. The lantern now holds 18 seconds and stops burning while the eye looks at you.

The stone figures in the crypt went through several versions in one day. The first ones were all the same. I asked for different poses and clothes, got them, and told Claude they looked like Playmobil. The next ones had real hands and creased coats. I noticed that none of them carried a light, which made no sense in a dark crypt, so they now hold a dead lantern or a flashlight. Then I asked for today's top ten to stand where each player was caught.

## WebStorm

I use WebStorm to run the game, run the tests and push the code. At first, Codex worked outside of it, in its own desktop app.

On December 26 I connected Codex to the agent chat in WebStorm, using my ChatGPT account, and it has worked there ever since. In the first session, Codex ran WebStorm's code inspection on the 89 files in `src`, `tests` and `scripts` and got 328 reports back. It went through all of them. 291 were false positives, 29 were not worth changing, and the 8 real ones were fixed, mostly dead code and small cleanups.

We took ten screenshots before and after to make sure the game had not changed. They match pixel for pixel. The [inspection report](docs/jetbrains/inspection.md) has the full list, with the reason for each decision.

The daily board for the second screen was also finished in that session. Everything after that was built from WebStorm too: the lantern timer, the blackouts, the light that comes from the eye, and the statues.
