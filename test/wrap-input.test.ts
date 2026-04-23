/**
 * Tests for the input-wrapping helper used by Read Mode.
 *
 * We don't import the class directly (it pulls in pi-tui peer deps). Instead
 * we re-implement the same algorithm here as a pure function and test it.
 * If the algorithm in index.ts is changed, keep this mirror in sync.
 *
 * Run with: node --test --import tsx test/wrap-input.test.ts
 */

import { test } from "node:test";
import assert from "node:assert/strict";

/** Mirror of ReadModeComponent.wrapInput (char-based wrap, cursor tracked). */
function wrapInput(
	text: string,
	cursor: number,
	wrapWidth: number,
): { lines: string[]; cursorRow: number; cursorCol: number } {
	const lines: string[] = [];
	let current = "";
	let currentWidth = 0;
	let idx = 0;
	let cursorRow = 0;
	let cursorCol = 0;
	let cursorPlaced = false;
	const place = () => {
		cursorRow = lines.length;
		cursorCol = currentWidth;
		cursorPlaced = true;
	};
	for (const ch of text) {
		if (idx === cursor && !cursorPlaced) place();
		const w = 1; // tests use ASCII only
		if (currentWidth + w > wrapWidth) {
			lines.push(current);
			current = "";
			currentWidth = 0;
			if (cursorPlaced && cursorRow === lines.length - 1 && cursorCol === wrapWidth) {
				cursorRow = lines.length;
				cursorCol = 0;
			}
		}
		current += ch;
		currentWidth += w;
		idx += ch.length;
	}
	if (idx === cursor && !cursorPlaced) {
		if (currentWidth >= wrapWidth) {
			lines.push(current);
			current = "";
			currentWidth = 0;
		}
		place();
	}
	lines.push(current);
	return { lines, cursorRow, cursorCol };
}

// Short text fits on one line.
test("short text produces a single line", () => {
	const r = wrapInput("hello", 0, 10);
	assert.deepEqual(r.lines, ["hello"]);
});

// Text exactly equal to wrap width stays on one line.
test("text equal to wrap width is not broken", () => {
	const r = wrapInput("abcde", 0, 5);
	assert.equal(r.lines.length, 1);
});

// Text longer than wrap width breaks into multiple lines.
test("long text wraps at wrap width", () => {
	const r = wrapInput("abcdefghij", 0, 5);
	assert.deepEqual(r.lines, ["abcde", "fghij"]);
});

// Cursor at start is at (0,0).
test("cursor at start maps to row 0 col 0", () => {
	const r = wrapInput("abcdefghij", 0, 5);
	assert.deepEqual({ row: r.cursorRow, col: r.cursorCol }, { row: 0, col: 0 });
});

// Cursor in the middle of the first visual line.
test("cursor within first line maps to that line", () => {
	const r = wrapInput("abcdefghij", 3, 5);
	assert.deepEqual({ row: r.cursorRow, col: r.cursorCol }, { row: 0, col: 3 });
});

// Cursor exactly at the wrap boundary moves to the next line's col 0.
test("cursor at wrap boundary moves to next line", () => {
	const r = wrapInput("abcdefghij", 5, 5);
	assert.deepEqual({ row: r.cursorRow, col: r.cursorCol }, { row: 1, col: 0 });
});

// Cursor at end of text when last line is full starts a fresh empty line.
test("cursor at end of exactly-full text creates trailing empty line", () => {
	const r = wrapInput("abcde", 5, 5);
	assert.equal(r.lines.length, 2);
	assert.deepEqual({ row: r.cursorRow, col: r.cursorCol }, { row: 1, col: 0 });
});

// Cursor at end of partially-filled last line stays on it.
test("cursor at end of partial last line stays on it", () => {
	const r = wrapInput("abcdefg", 7, 5);
	assert.deepEqual({ row: r.cursorRow, col: r.cursorCol }, { row: 1, col: 2 });
});

// Empty text yields a single empty visual line so the cursor has somewhere to render.
test("empty text produces one empty line", () => {
	const r = wrapInput("", 0, 10);
	assert.deepEqual(r.lines, [""]);
});
