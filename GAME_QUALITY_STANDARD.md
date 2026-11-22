# ARENA — 20 oyun kalite standardı

ARENA is a curated collection of **exactly 20 full games**, not a collection of throwaway mini-games. The 20 launch titles are:

1. Milyoner
2. Dini İmtihan
3. Passaparola
4. Kelime Oyunu
5. Wordle
6. Okey
7. 101
8. Batak
9. Poker
10. Tavla
11. Dama
12. Sudoku 9×9
13. İşlem Oyunu
14. 2048
15. XOX
16. Connect Four
17. Car Jam
18. Match Triple
19. Klasik Yılan
20. Klasik Tetris

## Product bar

- Each title must be a complete game with a coherent start, pause/resume where appropriate, restart, exit, rules, scoring, win/loss conditions, and persistent best/progress where appropriate.
- Real rules and valid moves; no decorative controls, fake opponents, fake multiplayer, or placeholder screens.
- Every title gets its own considered visual identity, board/table, animations, sound design, responsive touch controls, haptics where supported, and polished result states.
- Asset quality is a feature, not a size target. High-quality original art, sound, and animation are welcome; bundle only assets that materially improve play and keep loading performant.
- Mobile-first Android portrait and landscape layouts, safe areas, readable typography, accessibility, offline operation, and low-end device performance.
- Add automated rules/logic tests and a repeatable gameplay checklist for every game. A card being clickable is not a passing test.
- Release gate: all 20 games pass gameplay checks, Android build succeeds, APK installs, and a real-device smoke test is recorded. Do not claim a device test that was not performed.

## Classic Tetris

Standalone game module, not a generic mini-game route. Required baseline: 10×20 playfield, seven tetrominoes, rotation, collision, line clears, scoring, levels/speed progression, ghost piece, hold, next-piece preview, hard drop, pause/resume, restart, game-over, keyboard and touch controls, persistent high score. Future polish: configurable controls, sound/music settings, haptics, particles and accessible contrast.
