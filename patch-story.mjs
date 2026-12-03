import fs from 'node:fs'
const s = JSON.parse(fs.readFileSync('story.json', 'utf8'))
const B = (n) => s.beats[n - 1]
const fixFace = (f) => (f === 'sly' ? 'smirk' : f === 'proud' ? 'grin' : f)

// 1: drop the wordless filler shot, cut on a real word
B(1).shots.splice(1, 1)
B(1).shots[1].on = 'hours'
// 2: toby's reaction shot repeats on "tuesday" and pushes the wet shot late
B(2).shots.splice(1, 1)
// 11: first shot in a new place is wide
B(11).shots[0].frame = 'wide'
B(11).shots[0].does = 'ryan stands in the shower wearing goggles and smirks'
// 24: the fitter's "walks in" makes no sense in a living room
B(24).shots[1].frame = 'medium'
B(24).shots[1].does = 'ryan grabs the arm of the sofa and sits down'
B(24).shots[2].does = 'ryan grins and puts both hands on his chest'
// 30: he is already in the room; the added shot must carry the shout
B(30).shots[1].frame = 'medium'
B(30).shots[1].does = 'ryan stomps his foot and points at the door'
// 39: he arrives at the door, he does not "walk in"
B(39).shots[1].frame = 'medium'
B(39).shots[1].does = 'ryan grabs the door handle and shakes it'
B(39).shots[2].does = 'ryan presses his ear to the closed door'
for (const b of s.beats) for (const sh of b.shots) {
  if (typeof sh.face === 'string') sh.face = fixFace(sh.face)
  else if (sh.face && typeof sh.face === 'object') for (const k of Object.keys(sh.face)) sh.face[k] = fixFace(sh.face[k])
}
fs.writeFileSync('story.json', JSON.stringify(s, null, 1) + '\n')
console.log('patched')
