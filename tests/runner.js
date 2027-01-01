'use strict';
// Runs every test file in order and prints a unified report.
//   node tests/runner.js            — run everything
//   node tests/runner.js smoke      — run files whose name contains "smoke"
const path = require('path');
const t = require('./t');

const FILES = [
  'smoke.js',
  'assets.test.js',
  'ai_bruiser_lead.test.js',
  'core_unit.test.js',
  'variants_test.js',
  'ai_noise.test.js',
  'roadmap.test.js',
  'run_to_win.test.js',
  'ai_scout_lane.test.js',
  'save_restore.test.js',
  'profile_legacy_import.test.js',
  'music_pools.test.js',
  'achievements.test.js', 'achievements_counting.test.js', 'level_up.test.js', 'tutorial_merchant.test.js', 'tutorial_versus.test.js', 'achievements_modes.test.js', 'play_list.test.js', 'stash_order.test.js', 'play_ach.test.js', 'android_play.test.js',
  'ai_tactician_reacts.test.js',
  'contracts_test.js',
  'ironman_test.js',
  'ai_blind_listens.test.js',
  'hunter_test.js', 'hunter_balance.test.js', 'mino_free.test.js', 'mino_ai_move.test.js', 'phone_view.test.js', 'resume_unstick.test.js',
  'endless_test.js',
  'speed_ceiling.test.js',
  'pressures.test.js',
  'milestones.test.js',
  'toast_bottom.test.js',
  'map_margin.test.js',
  'steps_even.test.js',
  'opening_video.test.js',
  'build_stamp.test.js',
  'contract_why.test.js', 'horn_mirror.test.js', 'minotaur_voices.test.js', 'credits.test.js', 'players_list.test.js', 'versus.test.js', 'player_steps.test.js', 'phone_layout.test.js', 'docs_master.test.js', 'game_pace.test.js', 'run_charge.test.js', 'prey_ai.test.js', 'shop_ai.test.js', 'bot_tools.test.js', 'bot_team.test.js', 'blind_sight.test.js', 'bell_lure.test.js',
  'pickaxe_tink.test.js', 'pickaxe_limit.test.js',
  'xray.test.js',
  'pc_polish.test.js',
  'pressures_fog_quiet.test.js',
  'pressures_famine_hounds.test.js',
  'pressures_exit_memory.test.js',
  'pressures_walls_lockdown.test.js',
  'audit_fixes.test.js',
  'crash_recorder.test.js',
  'pixellab.test.js',
  'unarmed_start.test.js',
  'danger.test.js',
  'runmods_hud.test.js',
  'ai_smarter.test.js',
  'item_icons.test.js',
  'tutorial.test.js',
  'tutorial_tips.test.js',
  'stacking.test.js',
  'lazy_assets.test.js',
  'line_of_sight.test.js',
  'levelup_guard.test.js',
  'replay_heads_names.test.js',
  'shop_sounds.test.js',
  'aiming.test.js',
  'variant_unlocks.test.js',
  'hunter_no_fog.test.js', 'hunter_retry.test.js', 'mino_tricks.test.js', 'mino_rubble.test.js', 'mino_decoy.test.js', 'mino_upgrades.test.js', 'mino_trick_ai.test.js', 'mino_aim.test.js', 'vs_rooms.test.js', 'quit_title.test.js', 'retry.test.js', 'stash_full.test.js', 'tier_gold.test.js', 'escape_pay.test.js', 'run_clock.test.js', 'landscape_layout.test.js', 'player_feet.test.js', 'credits_scroll.test.js', 'save_backup.test.js', 'weapon_sounds.test.js', 'held_glow.test.js', 'colourblind.test.js', 'fonts.test.js', 'android_shell.test.js', 'aim_help.test.js', 'commands.test.js', 'devoured.test.js', 'seats.test.js', 'audit_dec20.test.js', 'audit_dec25.test.js', 'quick_phrases.test.js', 'net.test.js', 'relay.test.js', 'lobby.test.js', 'pc_play.test.js', 'versus_rewards.test.js', 'looks.test.js', 'foot_sync.test.js', 'buff_bars.test.js', 'explosions_fullscreen.test.js', 'load_veil.test.js',
  'hunter_head_icons.test.js',
  'sound_cutoff.test.js',
  'trap_rooms.test.js',
  'arrow_wall.test.js',
  'blades.test.js',
  'pitfall.test.js',
  'rolling_stone.test.js',
  'trap_art.test.js',
  'hinge_door.test.js',
  'fire_vents.test.js',
  'statues.test.js',
  'levers.test.js',
  'memory_tiles.test.js',
  'rune_wheels.test.js',
  'glyph_hopscotch.test.js',
  'plates_blocks.test.js',
  'interaction_doors.test.js',
  'guarded_vault.test.js',
  'trap_contracts.test.js',
];

const filter = process.argv[2] || '';
const chosen = FILES.filter(f => f.includes(filter));

for (const f of chosen) {
  t.setFile(f);
  const t0 = Date.now();
  process.stdout.write(`\n── ${f} ──\n`);
  try {
    require(path.join(__dirname, f));
  } catch (e) {
    t.test(`${f} (file-level)`, () => { throw e; });
  }
  process.stdout.write(`   (${Date.now() - t0} ms)\n`);
}

const { results, counts } = t.summary();
console.log('\n════════════ RESULTS ════════════');
for (const r of results) {
  const icon = { PASS: '  ✓', FAIL: '  ✗', 'KNOWN-BUG': '  ⚠', 'FIXED?': '  ?' }[r.status];
  console.log(`${icon} [${r.status}] ${r.file} :: ${r.name}${r.message ? '\n        ' + r.message : ''}`);
}
console.log('─────────────────────────────────');
console.log(`PASS ${counts.PASS} · FAIL ${counts.FAIL} · KNOWN-BUG ${counts['KNOWN-BUG']} · FIXED? ${counts['FIXED?']}`);
process.exitCode = counts.FAIL > 0 ? 1 : 0;
