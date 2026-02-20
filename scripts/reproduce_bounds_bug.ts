
import { Grid } from './src/engine/Grid';

const grid = new Grid();
// Default size 20x20

// Check Valid
const valid19 = grid.isValid(19, 0);
const valid20 = grid.isValid(20, 0); // SHOULD be false, likely true
const valid21 = grid.isValid(21, 0);

console.log(`(19,0) Valid? ${valid19}`);
console.log(`(20,0) Valid? ${valid20} (Expected: false)`);
console.log(`(21,0) Valid? ${valid21}`);

if (valid20) {
    console.log("FAIL: (20,0) is considered valid (Bug confirmed)");
} else {
    console.log("PASS: (20,0) is invalid");
}
