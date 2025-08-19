"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const greet_1 = require("../src/greet");
test('greet default', () => {
    expect((0, greet_1.greet)()).toBe('Hello, world!');
});
test('greet name', () => {
    expect((0, greet_1.greet)('Alice')).toBe('Hello, Alice!');
});
//# sourceMappingURL=greet.test.js.map
