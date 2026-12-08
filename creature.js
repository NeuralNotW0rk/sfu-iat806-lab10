// IAT 806 · Lab 10 starter · personalities.js
// ------------------------------------------------------------
// Everything that makes brave and timid creatures DIFFERENT
// lives in this file. The Creature class doesn't know which
// personality it has. It just asks it:
// "how do I react to the target and the creatures around me?"
//
// To add a new personality you only touch THIS file:
//   1. write a class that extends Personality
//   2. add it to the list in randomPersonality()
//
// index.html loads this file BEFORE sketch.js.
// ------------------------------------------------------------

// what every personality has: a colour, a findTarget(), a react() and a flee()
class Personality {
  constructor(color, radius) {
    this.color = color;
    this.radius = radius;
    // false: only react while chasing (the target is close)
    // true:  react every frame, whatever state the creature is in
    this.alwaysReacts = false;
  }

  // what this personality pays attention to.
  // The default is the closest annoyed creature (null if there are none).
  findTarget(creature, others) {
    let closest = null;
    let closestDistance = Infinity;
    for (let other of others) {
      if (other.personality instanceof Annoyed) {
        let distance = creature.position.dist(other.position);
        if (distance < closestDistance) {
          closest = other;
          closestDistance = distance;
        }
      }
    }
    return closest ? closest.position : null;
  }

  // how this personality reacts to the target and the creatures
  // around it. Every personality writes its own react().
  react(creature, target, others) { }

  // run straight away from the target.
  // A personality can use this one, or write its own flee().
  flee(creature, target) {
    creature.flee(target, 6, 0.4);
  }
}

class Brave extends Personality {
  constructor() {
    super([255, 200, 0], random(9, 11)); // yellow, flees slowly, radius 9–11
  }

  // comes at you fast
  react(creature, target, others) {
    creature.chase(target, 6, 0.4);
  }
}

class Timid extends Personality {
  constructor() {
    super([140, 190, 255], random(11, 13)); // blue, flees fast, radius 11–13
  }

  // comes at you slowly
  react(creature, target, others) {
    creature.chase(target, 2, 0.03);
  }
}

class Annoyed extends Personality {
  constructor() {
    super([130, 130, 130], 14); // grey
    this.crowdRange = 80;  // how close counts as "crowding" it
    this.crowdLimit = 6;   // this many creatures in range sets it off
    this.scareRange = 150; // how far the scare reaches
    this.scareFrames = 30; // how long it stays puffed up (~half a second)
    this.alwaysReacts = true; // a crowd can annoy it at any time
  }

  // keeps an eye on the mouse
  findTarget(creature, others) {
    return createVector(mouseX, mouseY);
  }

  // doesn't chase. Gets annoyed when too many creatures crowd it
  react(creature, target, others) {
    if (creature.state !== STATES.scaring && this.isCrowded(creature, others)) {
      creature.state = STATES.scaring;
      creature.stateTimer = this.scareFrames;
      this.scare(creature, others);
    }
  }

  // only non-annoyed creatures count toward a crowd (or get scared).
  bothers(other) {
    return !(other.personality instanceof Annoyed);
  }

  isCrowded(creature, others) {
    let crowd = 0;
    for (let other of others) {
      if (this.bothers(other) && other.position.dist(creature.position) < this.crowdRange) {
        crowd++;
      }
    }
    return crowd >= this.crowdLimit;
  }

  // everyone within range starts fleeing
  scare(creature, others) {
    for (let other of others) {
      if (this.bothers(other) && other.position.dist(creature.position) < this.scareRange) {
        other.state = STATES.fleeing;
      }
    }
  }
}

function randomPersonality() {
  return random([new Brave(), new Timid()]);
}

class BallCreature extends Ball {
  constructor(position = createVector(0.0, 0.0), personality, audioEngine = undefined) {
    super(position, personality.radius, color(0, 0, 0));
    this.personality = personality;
    this.state = STATES.wandering;
    this.stateTimer = 0; // frames left in a timed state (like scaring)
    this.target = null;  // what it's paying attention to (from findTarget)
    this.audioEngine = audioEngine;
  }

  update(others = []) {
    super.update();

    // ask the personality what to pay attention to
    let target = this.personality.findTarget(this, others);
    this.target = target;
    if (!target) {
      // nothing to pay attention to: just wander
      this.state = STATES.wandering;
      this.wander();
      return;
    }

    let distance = this.position.dist(target);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (distance < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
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

      case STATES.scaring:
        this.velocity.mult(0.8); // stop while puffed up
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          this.state = STATES.wandering;
        }
        break;
    }

    // ask the personality how to react: while chasing,
    // or every frame if it always reacts
    if (this.state === STATES.chasing || this.personality.alwaysReacts) {
      this.personality.react(this, target, others);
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

  show() {
    let x = this.position.x;
    let y = this.position.y;

    let size = this.radius * 2;
    if (this.state === STATES.scaring) {
      size *= 1.3; // puff up while scaring
    }

    stroke(0);
    strokeWeight(1);
    if (this.state === STATES.fleeing) {
      fill(255, 90, 90);
    } else if (this.state === STATES.scaring) {
      fill(150, 0, 0); // dark red
    } else {
      fill(this.personality.color);
    }
    circle(x, y, size);

    // look at the target, or where we're heading if there isn't one
    let angle = this.target
      ? atan2(this.target.y - y, this.target.x - x)
      : this.velocity.heading();
    // the eye was designed for a creature of radius 15,
    // so scale it to this creature's size (puffed up included)
    let s = size / 2 / 15;
    fill(255);
    circle(x + cos(angle) * 6 * s, y + sin(angle) * 6 * s, 12 * s);
    fill(0);
    circle(x + cos(angle) * 8 * s, y + sin(angle) * 8 * s, 5 * s);
  }

  ping() {
    if (this.audioEngine) {
      this.audioEngine.playGrain(this.mass, this.position.x);
    }
  }
}