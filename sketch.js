// IAT 806 · Lab 10 starter
// ------------------------------------------------------------
// The creature sketch from class. Creatures wander around, chase
// their target when it comes close, and run away when you click
// near them.
//
// The three places you can change it:
//
//   1. STATES   → the STATES list, the switch in update(), and show()
//   2. TARGET   → draw() decides what the creatures react to
//   3. PERSONALITIES → personalities.js. How each kind of creature
//                     chases, flees, and what colour it is.
// ------------------------------------------------------------


let creatures = [];
let enemy;
let bounds; // the walls the ball creatures bounce off

function setup() {
  let canvas = createCanvas(600, 400);
  canvas.parent("sketch-holder"); // put the canvas inside <div id="sketch-holder">

  enemy = new Ball();

  // a box the size of the canvas, centred on it
  bounds = new Box(createVector(width / 2, height / 2), width, height);
  for (let i = 0; i < 20; i++) {
    creatures.push(
      new BallCreature(createVector(random(width), random(height)), randomPersonality()),
    );
  }
}

function draw() {
  background(240);

  // what do the creatures react to? Pick one:
  //let target = { x: mouseX, y: mouseY }; // the mouse
  let target = createVector(mouseX, mouseY);
  // let target = { x: enemy.x, y: enemy.y }; // the red ball

  for (let c of creatures) {
    c.update(target);
    bounds.checkCollision(c);
    c.show(target);
  }

  // the red ball. Uncomment to see it.
  // enemy.move();
  // enemy.show();

  noStroke();
  fill(0);
  textSize(12);
  text("move the mouse near them · click to scare them", 10, 20);
}

function mousePressed() {
  for (let c of creatures) {
    if (c.position.dist(createVector(mouseX, mouseY)) < 150) {
      c.state = STATES.fleeing;
    }
  }
}
