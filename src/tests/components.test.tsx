import { describe, it, expect } from 'vitest';
import { CONSTRUCT_ZERO_FRAMES } from '../utils/asciiArt';

describe('CyberZero UI Components & ASCII Frame Consistency', () => {
  describe('Construct ZERO ASCII Animations', () => {
    it('should verify all frames have EXACTLY 9 lines to prevent layout shaking', () => {
      Object.values(CONSTRUCT_ZERO_FRAMES).forEach((art) => {
        const lines = art.split('\n');
        expect(lines.length).toBe(9);
      });
    });

    it('should verify eyes section is identical in all talking frames', () => {
      const idleLines = CONSTRUCT_ZERO_FRAMES.idle.split('\n');
      const talk1Lines = CONSTRUCT_ZERO_FRAMES.talking1.split('\n');
      const talk2Lines = CONSTRUCT_ZERO_FRAMES.talking2.split('\n');

      // First 5 lines are upper face (eyes & forehead)
      for (let i = 0; i < 5; i++) {
        expect(talk1Lines[i]).toBe(idleLines[i]);
        expect(talk2Lines[i]).toBe(idleLines[i]);
      }
    });
  });
});
