import fs from 'node:fs'
const s = JSON.parse(fs.readFileSync('story.json', 'utf8'))
const map = {
  'the highway': [1, 4],
  'the wedding': [5, 6, 7],
  'the fountain': [2, 3, 8, 9, 10],
  'the bathroom': [11],
  'the classroom': [12],
  'the dinner table': [13, 14],
  "ryan's room": [15, 16, 17, 18, 19, 20],
  'the living room': [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38],
  "lily's room": [39, 40, 41, 42],
}
for (const p of s.places) p.lines = map[p.name]
fs.writeFileSync('story.json', JSON.stringify(s, null, 1) + '\n')
console.log('places got their lines')
