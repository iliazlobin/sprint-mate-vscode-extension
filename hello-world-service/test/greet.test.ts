import { greet } from '../src/greet';

test('greet default', () => {
  expect(greet()).toBe('Hello, world!');
});

test('greet name', () => {
  expect(greet('Alice')).toBe('Hello, Alice!');
});
