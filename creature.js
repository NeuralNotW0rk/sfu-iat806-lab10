// IAT 806 · Lab 10 starter · personalities.js
// ------------------------------------------------------------
// Everything that makes brave and timid creatures DIFFERENT
// lives in this file. The Creature class doesn't know which
// personality it has. It just asks it: "how do I chase?"
//
// To add a new personality you only touch THIS file:
//   1. write a class that extends Personality
//   2. add it to the list in randomPersonality()
//
// index.html loads this file BEFORE sketch.js.
// ------------------------------------------------------------

const creatureRadius = 15;


// what every personality has: a colour, a chase() and a flee()
class Personality {
  constructor(color) {
    this.color = color;
  }

  // every personality writes its own chase()
  chase(creature, target) { }

  // run straight away from the target.
  // A personality can use this one, or write its own flee().
  flee(creature, target) {
    creature.flee(target, 6, 0.4);
  }
}

class Brave extends Personality {
  constructor() {
    super([255, 200, 0]); // yellow, flees slowly
  }

  // comes at you fast
  chase(creature, target) {
    creature.chase(target, 6, 0.4);
  }
}

class Timid extends Personality {
  constructor() {
    super([140, 190, 255]); // blue, flees fast
  }

  // comes at you slowly
  chase(creature, target) {
    creature.chase(target, 2, 0.03);
  }
}

// the only place that lists every personality
function randomPersonality() {
  return random([new Brave(), new Timid()]);
}

class Creature {
  constructor(x, y, personality) {
    this.x = x;
    this.y = y;
    this.personality = personality; // a Brave, a Timid, ... from personalities.js
    this.state = STATES.wandering;
  }

  update(target) {
    let d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (d < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target); // ask the personality
        if (d > 150) {
          this.state = STATES.wandering;
        }
        break;

      case STATES.fleeing:
        this.personality.flee(this, target); // ask the personality
        if (d > 200) {
          this.state = STATES.wandering;
        }
        break;
    }

    // stay on the canvas
    this.x = constrain(this.x, 15, width - 15);
    this.y = constrain(this.y, 15, height - 15);
  }

  // jitter around
  wander() {
    this.x += random(-2, 2);
    this.y += random(-2, 2);
  }

  show(target) {
    stroke(0);
    strokeWeight(1);
    if (this.state === STATES.fleeing) {
      fill(255, 90, 90);
    } else {
      fill(this.personality.color);
    }
    circle(this.x, this.y, creatureRadius * 2);

    // the eye looks at the target
    let angle = atan2(target.y - this.y, target.x - this.x);
    fill(255);
    circle(this.x + cos(angle) * 6, this.y + sin(angle) * 6, 12);
    fill(0);
    circle(this.x + cos(angle) * 8, this.y + sin(angle) * 8, 5);
  }
}

class BallCreature extends Ball {
  constructor(position = createVector(0.0, 0.0), personality, audioEngine = undefined) {
    super(position, creatureRadius, color(0, 0, 0));
    this.personality = personality;
    this.state = STATES.wandering;
    this.audioEngine = audioEngine;
  }

  update(target) {
    super.update();

    let distance = this.position.dist(target);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (distance < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target); // ask the personality
        if (distance > 150) {
          this.state = STATES.wandering;
        }
        break;

      case STATES.fleeing:
        this.personality.flee(this, target); // ask the personality
        if (distance > 200) {
          this.state = STATES.wandering;
        }
        break;
    }
  }

  wander(maxSpeed = 1.0, maxForce = 1.0, maxTurn = 0.2) {
    let heading = this.velocity.mag() > 0.01 ? this.velocity.heading() : random(TWO_PI);
    heading += random(-maxTurn, maxTurn);
    let desired = p5.Vector.fromAngle(heading, maxSpeed);
    this.steer(desired, maxForce);
  }

  steer(desired, maxForce) {
    let force = desired.sub(this.velocity).limit(maxForce);
    this.accelerate(force);
  }

  chase(target, maxSpeed = 3, maxForce = 0.1) {
    let offset = p5.Vector.sub(target, this.position);

    let brakingSpeed = Math.sqrt(2 * (maxForce * 0.5) * offset.mag());
    let desired = offset.setMag(Math.min(maxSpeed, brakingSpeed));
    this.steer(desired, maxForce);
  }

  flee(target, maxSpeed = 3, maxForce = 0.1) {
    let desired = p5.Vector.sub(this.position, target).setMag(maxSpeed);
    this.steer(desired, maxForce);
  }

  show(target) {
    let x = this.position.x;
    let y = this.position.y;

    stroke(0);
    strokeWeight(1);
    if (this.state === STATES.fleeing) {
      fill(255, 90, 90);
    } else {
      fill(this.personality.color);
    }
    circle(x, y, this.radius * 2);

    let angle = atan2(target.y - y, target.x - x);
    fill(255);
    circle(x + cos(angle) * 6, y + sin(angle) * 6, 12);
    fill(0);
    circle(x + cos(angle) * 8, y + sin(angle) * 8, 5);
  }

  ping() {
    if (this.audioEngine) {
      this.audioEngine.playGrain(this.mass, this.position.x);
    }
  }
}