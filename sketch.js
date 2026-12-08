// IAT 806 · Lab 10 starter
// ------------------------------------------------------------
// The creature sketch from class. Creatures wander around, chase
// their target when it comes close, and run away when you click
// near them.
//
// The three places you can change it:
//
//   1. STATES   → the STATES list, the switch in update(), and show()
//   2. TARGET   → each personality's findTarget() (creature.js)
//                 decides what the creatures react to
//   3. PERSONALITIES → personalities.js. How each kind of creature
//                     chases, flees, and what colour it is.
// ------------------------------------------------------------

const creatureCount = 40;
const annoyedCount = 3;

// sound (same settings as assignment 02)
const baseGain = 0.5;
const freqBase = 200;
const freqMin = 200;
const freqMax = 800;

let creatures = [];
let bounds; // the walls the ball creatures bounce off
let audio;

function setup() {
  let canvas = createCanvas(600, 400);
  canvas.parent("sketch-holder"); // put the canvas inside <div id="sketch-holder">

  audio = new AudioEngine(baseGain, freqBase, freqMin, freqMax);
  audio.mapPan(0, width);         // left/right = left/right speaker
  audio.adaptGain(creatureCount); // more creatures = quieter bumps

  // a box the size of the canvas, centred on it
  bounds = new Box(createVector(width / 2, height / 2), width, height);
  for (let i = 0; i < annoyedCount; i++) {
    creatures.push(
      new BallCreature(createVector(random(width), random(height)), new Annoyed(), audio),
    );
  }
  for (let i = 0; i < creatureCount - annoyedCount; i++) {
    creatures.push(
      new BallCreature(createVector(random(width), random(height)), randomPersonality(), audio),
    );
  }

  // heavier = lower pitch, from the lightest to the heaviest creature
  let masses = creatures.map((c) => c.mass);
  audio.mapFrequency(max(masses), min(masses));
}

function draw() {
  background(240);

  // each creature's personality decides what it reacts to
  for (let i = 0; i < creatures.length; i++) {
    creatures[i].update(creatures);
    if (bounds.checkCollision(creatures[i])) {
      creatures[i].ping();
    }
    for (let j = i + 1; j < creatures.length; j++) {
      if (creatures[i].checkCollision(creatures[j])) {
        creatures[i].ping();
        creatures[j].ping();
      }
    }
    creatures[i].show();
  }
}

// browsers only allow sound after the user clicks on the page
function mousePressed() {
  Tone.start();
}
