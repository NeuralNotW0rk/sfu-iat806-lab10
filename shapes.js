// every state a creature can be in
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  scaring: "scaring", // a short burst that scares off nearby creatures
};

class Box {
    constructor(position, width, height, top = true) {
        this.position = position;
        this.width = width;
        this.height = height;
        this.top = top;
    }

    // We're only doing bounding boxes for now.
    checkCollision(shape) {
        let xMin = this.position.x - this.width / 2;
        let xMax = this.position.x + this.width / 2;
        let yMin = this.position.y - this.height / 2;
        let yMax = this.position.y + this.height / 2;

        // x bounds
        if (xMin !== undefined && shape.position.x <= xMin + shape.radius) {
            shape.velocity.x = -shape.velocity.x * shape.elasticity;
            shape.position.x = xMin + shape.radius;
            return true;
        }
        if (xMax !== undefined && shape.position.x >= xMax - shape.radius) {
            shape.velocity.x = -shape.velocity.x * shape.elasticity;
            shape.position.x = xMax - shape.radius;
            return true;
        }

        // y bounds
        if (this.top && yMin !== undefined && shape.position.y <= yMin + shape.radius) {
            shape.velocity.y = -shape.velocity.y * shape.elasticity;
            shape.position.y = yMin + shape.radius;
            return true;
        }
        if (yMax !== undefined && shape.position.y >= yMax - shape.radius) {
            shape.velocity.y = -shape.velocity.y * shape.elasticity;
            shape.position.y = yMax - shape.radius;
            return true;
        }
        return false;
    }
}

class Ball {
    constructor(position = createVector(0.0, 0.0), radius, color) {
        // Radius
        this.radius = radius;

        // Spatial vectors
        this.position = position;
        this.velocity = createVector(0.0, 0.0);

        // Material
        this.color = color;

        // Physical properties
        this.drag = 0.0;
        this.elasticity = 1.0;
        this.mass = Math.PI * radius * radius;
    }

    render() {
        noStroke();

        fill(this.color);
        circle(this.position.x, this.position.y, this.radius * 2);
    }

    update() {
        // Move
        this.position.add(this.velocity);

        // Drag
        this.velocity.mult(1.0 - this.drag);
    }

    checkCollision(shape, internal = false) {
        let distance = shape.position.dist(this.position);
        let normal = shape.position.copy().sub(this.position).normalize();

        if (internal && distance > this.radius - shape.radius) {
            shape.velocity.reflect(normal).mult(shape.elasticity);
            shape.position = this.position.copy().add(normal.copy().mult(this.radius - shape.radius));
            return true;
        }
        if (!internal && distance < this.radius + shape.radius) {
            // Normal impulse
            let j = (this.mass * shape.mass) / (this.mass + shape.mass) * (1 + this.elasticity) * shape.velocity.copy().sub(this.velocity).dot(normal);

            // Apply impulse
            this.velocity.add(normal.copy().mult(j / this.mass));
            shape.velocity.add(normal.copy().mult(-j / shape.mass));

            // Remove any overlap
            let overlap = this.radius + shape.radius + 1 - distance;
            let total = this.mass + shape.mass;
            this.position.sub(normal.copy().mult(overlap * shape.mass / total));
            shape.position.add(normal.copy().mult(overlap * this.mass / total));

            return true;
        }
        return false;
    }

    accelerate(acceleration) {
        this.velocity.add(acceleration);
    }
}